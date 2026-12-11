pub mod exports;
pub mod form_responses;

use std::collections::HashSet;

use laravel::db::Json;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::InvalidInput;

use crate::models::{Field, FieldKind, Form, FormResponse};

#[laravel::input]
#[validate(authenticated)]
pub struct FormInput {
    #[validate(
        required.message("Informe o título do formulário."),
        max_length(255).message("O título deve ter no máximo :max caracteres.")
    )]
    title: String,
    #[validate(max_length(2000).message("A descrição deve ter no máximo :max caracteres."))]
    description: Option<String>,
    #[validate(max_length(1000).message("A mensagem deve ter no máximo :max caracteres."))]
    success_message: Option<String>,
    #[serde(default)]
    is_published: bool,
    closes_at: Option<Timestamp>,
    #[serde(default)]
    #[validate(
        min_items(1).message("Adicione pelo menos uma pergunta."),
        max_items(100).message("Use no máximo :max perguntas.")
    )]
    fields: Vec<Field>,
}

pub async fn index() -> laravel::Result<Page> {
    let forms = Form::query()
        .with_count(Form::responses)
        .order_by(Form::created_at.desc())
        .get()
        .await?;

    Ok(inertia::render("Admin/Forms/Index", props! { forms }))
}

pub async fn create() -> Page {
    inertia::render("Admin/Forms/Create", props! {})
}

pub async fn store(Valid(input): Valid<FormInput>) -> laravel::Result<Redirect> {
    let fields = checked_fields(input.fields)?;
    let slug = Form::unique_slug(&input.title).await?;

    let form = create!(Form {
        title: &input.title,
        slug,
        description: input.description,
        success_message: input.success_message,
        is_published: input.is_published,
        closes_at: input.closes_at,
        fields: Json(fields),
    })
    .await?;

    inertia::flash("toast", "Formulário criado.")?;

    Ok(redirect!(edit, &form))
}

pub async fn show(form: Form) -> laravel::Result<Page> {
    let responses = form.responses().order_by(FormResponse::id.desc()).get().await?;

    Ok(inertia::render("Admin/Forms/Show", props! { form, responses }))
}

pub async fn edit(form: Form) -> Page {
    inertia::render("Admin/Forms/Edit", props! { form })
}

pub async fn update(mut form: Form, Valid(input): Valid<FormInput>) -> laravel::Result<Redirect> {
    let fields = checked_fields(input.fields)?;

    update!(form {
        title: &input.title,
        description: input.description,
        success_message: input.success_message,
        is_published: input.is_published,
        closes_at: input.closes_at,
        fields: Json(fields),
    })
    .await?;

    inertia::flash("toast", "Alterações salvas.")?;

    Ok(redirect!(edit, &form))
}

pub async fn destroy(form: Form) -> laravel::Result<Redirect> {
    form.delete().await?;

    inertia::flash("toast", "Formulário excluído.")?;

    Ok(redirect!(index))
}

fn checked_fields(mut fields: Vec<Field>) -> laravel::Result<Vec<Field>> {
    let mut errors = InvalidInput::new();
    let mut ids = HashSet::new();

    for (index, field) in fields.iter_mut().enumerate() {
        if !ids.insert(field.id.clone()) {
            errors.add(format!("fields.{index}.id"), "Pergunta duplicada.");
        }

        if field.kind.has_options() {
            if field.options.is_empty() {
                errors.add(format!("fields.{index}.options"), "Adicione pelo menos uma opção.");
            }
        } else {
            field.options.clear();
        }

        if field.kind != FieldKind::Scale {
            field.min_label = None;
            field.max_label = None;
        }
    }

    if !errors.is_empty() {
        return Err(errors.into());
    }

    Ok(fields)
}
