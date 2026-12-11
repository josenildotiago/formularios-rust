use std::collections::{BTreeMap, HashMap};

use laravel::db::{Condition, Json};
use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use laravel::validation::InvalidInput;
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::models::FormResponse;

pub type Answers = BTreeMap<String, Value>;

const MAX_ANSWER_LENGTH: usize = 5000;

pub const SCALE: std::ops::RangeInclusive<u8> = 1..=5;

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum FieldKind {
    Text,
    Textarea,
    Email,
    Number,
    Date,
    Radio,
    Select,
    Checkbox,
    Scale,
}

impl FieldKind {
    pub fn has_options(self) -> bool {
        matches!(self, Self::Radio | Self::Select | Self::Checkbox)
    }
}

#[laravel::input]
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Field {
    #[validate(required, max_length(64))]
    pub id: String,
    pub kind: FieldKind,
    #[validate(
        required.message("Informe a pergunta."),
        max_length(255).message("A pergunta deve ter no máximo :max caracteres.")
    )]
    pub label: String,
    #[validate(max_length(500).message("O texto de ajuda deve ter no máximo :max caracteres."))]
    pub help: Option<String>,
    #[validate(max_length(255))]
    pub placeholder: Option<String>,
    #[serde(default)]
    pub required: bool,
    #[serde(default)]
    #[validate(
        max_items(50).message("Use no máximo :max opções."),
        distinct.message("As opções não podem se repetir."),
        each(
            required.message("A opção #:position não pode ficar vazia."),
            max_length(255).message("A opção #:position deve ter no máximo :max caracteres."),
        )
    )]
    pub options: Vec<String>,
    #[serde(default)]
    #[validate(max_length(100).message("O rótulo deve ter no máximo :max caracteres."))]
    pub min_label: Option<String>,
    #[serde(default)]
    #[validate(max_length(100).message("O rótulo deve ter no máximo :max caracteres."))]
    pub max_label: Option<String>,
}

#[model]
pub struct Form {
    pub id: u64,
    pub title: String,
    pub slug: String,
    pub description: Option<String>,
    pub success_message: Option<String>,
    pub fields: Json<Vec<Field>>,
    #[default]
    pub is_published: bool,
    pub closes_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub responses: HasMany<FormResponse>,
}

impl Form {
    pub fn open() -> Condition {
        Form::is_published.eq(true) & (Form::closes_at.is_null() | Form::closes_at.gt(laravel::now().timestamp()))
    }

    pub fn is_closed(&self) -> bool {
        self.closes_at
            .is_some_and(|closes_at| closes_at <= laravel::now().timestamp())
    }

    pub async fn unique_slug(title: &str) -> laravel::Result<String> {
        let base = match title.ascii().slug() {
            slug if slug.is_empty() => "formulario".to_owned(),
            slug => slug,
        };

        let mut slug = base.clone();
        let mut suffix = 2;

        while Form::query().filter(Form::slug.eq(&slug)).exists().await? {
            slug = format!("{base}-{suffix}");
            suffix += 1;
        }

        Ok(slug)
    }

    /// Checks submitted answers against the form's fields, keeping only answers to known fields...
    pub fn validate_answers(&self, submitted: &HashMap<String, Value>) -> Result<Answers, InvalidInput> {
        let mut answers = Answers::new();
        let mut errors = InvalidInput::new();

        for field in self.fields.iter() {
            match field.answer(submitted.get(&field.id)) {
                Ok(Some(value)) => {
                    answers.insert(field.id.clone(), value);
                }
                Ok(None) => {}
                Err(message) => {
                    errors.add(format!("answers.{}", field.id), message);
                }
            }
        }

        if errors.is_empty() { Ok(answers) } else { Err(errors) }
    }
}

impl Field {
    fn answer(&self, value: Option<&Value>) -> Result<Option<Value>, &'static str> {
        let Some(value) = value.and_then(present) else {
            return if self.required {
                Err("Este campo é obrigatório.")
            } else {
                Ok(None)
            };
        };

        if self.kind == FieldKind::Checkbox {
            return self.checked_options(&value).map(Some);
        }

        if self.kind == FieldKind::Scale {
            return scale_point(&value).map(|point| Some(Value::String(point.to_string())));
        }

        let Value::String(text) = &value else {
            return Err("Resposta inválida.");
        };

        let valid = match self.kind {
            FieldKind::Text | FieldKind::Textarea => text.chars().count() <= MAX_ANSWER_LENGTH,
            FieldKind::Email => is_email(text),
            FieldKind::Number => text.replace(',', ".").parse::<f64>().is_ok_and(f64::is_finite),
            FieldKind::Date => text.parse::<Date>().is_ok(),
            FieldKind::Radio | FieldKind::Select => self.options.contains(text),
            FieldKind::Checkbox | FieldKind::Scale => unreachable!(),
        };

        if !valid {
            return Err(match self.kind {
                FieldKind::Text | FieldKind::Textarea => "A resposta é longa demais.",
                FieldKind::Email => "Informe um e-mail válido.",
                FieldKind::Number => "Informe um número.",
                FieldKind::Date => "Informe uma data válida.",
                _ => "Escolha uma das opções.",
            });
        }

        Ok(Some(value))
    }

    fn checked_options(&self, value: &Value) -> Result<Value, &'static str> {
        let Value::Array(items) = value else {
            return Err("Resposta inválida.");
        };

        let chosen: Vec<&String> = items
            .iter()
            .filter_map(Value::as_str)
            .filter_map(|item| self.option(item))
            .collect();

        if chosen.len() != items.len() {
            return Err("Escolha apenas opções da lista.");
        }

        let ordered = self
            .options
            .iter()
            .filter(|option| chosen.contains(option))
            .cloned()
            .map(Value::String)
            .collect();

        Ok(Value::Array(ordered))
    }

    fn option(&self, name: &str) -> Option<&String> {
        self.options.iter().find(|option| *option == name)
    }
}

fn scale_point(value: &Value) -> Result<u8, &'static str> {
    let point = match value {
        Value::String(text) => text.parse::<u8>().ok(),
        Value::Number(number) => number.as_u64().and_then(|number| u8::try_from(number).ok()),
        _ => None,
    };

    point
        .filter(|point| SCALE.contains(point))
        .ok_or("Escolha um valor de 1 a 5.")
}

fn present(value: &Value) -> Option<Value> {
    match value {
        Value::Null => None,
        Value::String(text) if text.trim().is_empty() => None,
        Value::String(text) => Some(Value::String(text.trim().to_owned())),
        Value::Array(items) if items.is_empty() => None,
        other => Some(other.clone()),
    }
}

fn is_email(text: &str) -> bool {
    let Some((local, domain)) = text.split_once('@') else {
        return false;
    };

    !local.is_empty()
        && domain.contains('.')
        && !domain.starts_with('.')
        && !domain.ends_with('.')
        && !text.contains(char::is_whitespace)
}

#[factory(Form)]
pub struct FormFactory;

impl FormFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Form> {
        let title = fake.sentence();

        create!(Form {
            slug: title.ascii().slug(),
            title,
            description: fake.paragraph(),
            fields: Json(Vec::<Field>::new()),
        })
    }

    pub fn published(self) -> Self {
        self.state(|form, _| form.is_published(true))
    }

    pub fn with_fields(self, fields: Vec<Field>) -> Self {
        self.state(move |form, _| form.fields(Json(fields.clone())))
    }
}
