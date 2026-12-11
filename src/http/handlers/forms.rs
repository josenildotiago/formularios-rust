use laravel::inertia::{self, Page, props};

use crate::models::Form;

pub async fn index() -> laravel::Result<Page> {
    let forms = Form::query()
        .filter(Form::open())
        .order_by(Form::created_at.desc())
        .get()
        .await?;

    let forms: Vec<_> = forms
        .into_iter()
        .map(|form| {
            serde_json::json!({
                "slug": form.slug,
                "title": form.title,
                "description": form.description,
                "questions": form.fields.len(),
            })
        })
        .collect();

    Ok(inertia::render("Home", props! { forms }))
}

pub async fn show(form: Form) -> laravel::Result<Page> {
    if !form.is_published {
        laravel::abort!(404);
    }

    let closed = form.is_closed();

    Ok(inertia::render("Forms/Show", props! { form, closed }))
}
