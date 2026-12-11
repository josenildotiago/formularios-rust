use app::models::{Answers, Field, FieldKind, Form, FormResponse};
use laravel::testing::TestRequest;
use laravel::testing::prelude::*;

fn field(id: &str, kind: FieldKind, required: bool, options: &[&str]) -> Field {
    Field {
        id: id.into(),
        kind,
        label: format!("Pergunta {id}"),
        help: None,
        placeholder: None,
        required,
        options: options.iter().map(|option| option.to_string()).collect(),
        min_label: None,
        max_label: None,
    }
}

async fn survey() -> laravel::Result<Form> {
    Form::factory()
        .published()
        .with_fields(vec![
            field("name", FieldKind::Text, true, &[]),
            field("email", FieldKind::Email, false, &[]),
            field("rating", FieldKind::Radio, true, &["Bom", "Ruim"]),
            field(
                "topics",
                FieldKind::Checkbox,
                false,
                &["Preço", "Atendimento", "Entrega"],
            ),
        ])
        .create()
        .await
}

fn submit(app: &Application, form: &Form, answers: serde_json::Value) -> TestRequest {
    let url = format!("/formularios/{}", form.slug);

    app.post(format!("{url}/respostas"))
        .from(&url)
        .header("content-type", "application/json")
        .body(json!({ "answers": answers }).to_string())
}

#[laravel::test]
async fn the_home_page_lists_only_published_forms(app: Application) -> laravel::Result<()> {
    let published = Form::factory().published().create().await?;
    Form::factory().create().await?;

    app.get("/")
        .await
        .assert_inertia()
        .component("Home")
        .has_count("forms", 1)
        .equals("forms.0.slug", published.slug.as_str());

    Ok(())
}

#[laravel::test]
async fn draft_forms_cannot_be_viewed_or_answered(app: Application) -> laravel::Result<()> {
    let draft = Form::factory().create().await?;

    app.get(format!("/formularios/{}", draft.slug)).await.assert_not_found();
    submit(&app, &draft, json!({})).await.assert_not_found();

    Ok(())
}

#[laravel::test]
async fn visitors_can_answer_a_published_form(app: Application) -> laravel::Result<()> {
    let form = survey().await?;

    app.get(format!("/formularios/{}", form.slug))
        .await
        .assert_inertia()
        .component("Forms/Show")
        .has_count("form.fields", 4);

    submit(
        &app,
        &form,
        json!({
            "name": "  Maria  ",
            "email": "",
            "rating": "Bom",
            "topics": ["Entrega", "Preço"],
            "unknown": "ignored",
        }),
    )
    .await
    .assert_redirect_to(format!("/formularios/{}", form.slug));

    let responses = FormResponse::query()
        .filter(FormResponse::form_id.eq(form.id))
        .get()
        .await?;
    assert_eq!(responses.len(), 1);

    let expected: Answers = serde_json::from_value(json!({
        "name": "Maria",
        "rating": "Bom",
        "topics": ["Preço", "Entrega"],
    }))?;
    assert_eq!(*responses[0].answers, expected);

    Ok(())
}

#[laravel::test]
async fn answers_are_checked_against_each_question(app: Application) -> laravel::Result<()> {
    let form = survey().await?;

    submit(
        &app,
        &form,
        json!({
            "email": "not-an-email",
            "rating": "Ótimo",
            "topics": ["Preço", "Outro"],
        }),
    )
    .await
    .assert_redirect_back_with_errors(&["answers.name", "answers.email", "answers.rating", "answers.topics"]);

    app.assert_database_count("form_responses", 0).await;

    Ok(())
}

#[laravel::test]
async fn scale_questions_accept_only_one_to_five(app: Application) -> laravel::Result<()> {
    let form = Form::factory()
        .published()
        .with_fields(vec![field("nps", FieldKind::Scale, true, &[])])
        .create()
        .await?;

    submit(&app, &form, json!({ "nps": "6" }))
        .await
        .assert_redirect_back_with_errors(&["answers.nps"]);

    submit(&app, &form, json!({ "nps": 4 })).await.assert_redirect();

    let response = FormResponse::first_where(FormResponse::form_id.eq(form.id))
        .await?
        .expect("response was stored");
    assert_eq!(response.answers.get("nps"), Some(&json!("4")));

    Ok(())
}

#[laravel::test]
async fn closed_forms_leave_the_home_page_and_stop_accepting_answers(app: Application) -> laravel::Result<()> {
    let form = Form::factory()
        .published()
        .with_fields(vec![field("name", FieldKind::Text, false, &[])])
        .state(|form, _| form.closes_at(Some(laravel::now().timestamp() + 1.hours())))
        .create()
        .await?;

    app.get("/").await.assert_inertia().has_count("forms", 1);

    app.travel(2.hours());

    app.get("/").await.assert_inertia().has_count("forms", 0);
    app.get(format!("/formularios/{}", form.slug))
        .await
        .assert_inertia()
        .equals("closed", true);
    submit(&app, &form, json!({ "name": "Ana" }))
        .await
        .assert_redirect_back_with_errors(&["form"]);

    app.assert_database_count("form_responses", 0).await;

    Ok(())
}
