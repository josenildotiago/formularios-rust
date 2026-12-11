use laravel::inertia;
use laravel::prelude::*;

use crate::http::handlers::admin::forms;
use crate::models::{Form, FormResponse};

pub async fn destroy(form: Form, response: FormResponse) -> laravel::Result<Redirect> {
    response.delete().await?;

    inertia::flash("toast", "Resposta excluída.")?;

    Ok(redirect!(forms::show, &form))
}
