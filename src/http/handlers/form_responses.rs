use std::collections::HashMap;

use laravel::db::Json;
use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::Value;

use crate::http::handlers::forms;
use crate::models::{Form, FormResponse};

#[laravel::input]
#[validate(anyone)]
pub struct Submission {
    #[serde(default)]
    answers: HashMap<String, Value>,
}

pub async fn store(form: Form, Valid(submission): Valid<Submission>) -> laravel::Result<Redirect> {
    if !form.is_published {
        laravel::abort!(404);
    }

    if form.is_closed() {
        invalid!(form => "Este formulário foi encerrado e não aceita mais respostas.");
    }

    let answers = form.validate_answers(&submission.answers)?;

    create!(FormResponse {
        form: &form,
        answers: Json(answers)
    })
    .await?;

    inertia::flash("submitted", true)?;

    Ok(redirect!(forms::show, &form))
}
