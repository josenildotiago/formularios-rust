use app::models::{Answers, Field, FieldKind, Form, FormResponse, User};
use laravel::testing::TestRequest;
use laravel::testing::prelude::*;

fn json_body(app: &Application, method: &str, url: &str, body: serde_json::Value) -> TestRequest {
    let request = match method {
        "put" => app.put(url),
        _ => app.post(url),
    };

    request
        .from(url)
        .header("content-type", "application/json")
        .body(body.to_string())
}

fn question(id: &str, kind: &str, options: &[&str]) -> serde_json::Value {
    json!({ "id": id, "kind": kind, "label": format!("Pergunta {id}"), "help": null, "required": true, "options": options })
}

#[laravel::test]
async fn guests_are_sent_to_the_login_page(app: Application) {
    app.get("/admin/forms").await.assert_redirect_to("/login");
    app.post("/admin/forms").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn admins_see_their_forms_with_response_counts(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let form = Form::factory().create().await?;
    FormResponse::factory()
        .for_(FormResponse::form, &form)
        .count(2)
        .create()
        .await?;

    app.get("/admin/forms")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Admin/Forms/Index")
        .has_count("forms", 1)
        .equals("forms.0.responses_count", 2);

    Ok(())
}

#[laravel::test]
async fn admins_can_create_a_form_with_questions(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    json_body(
        &app,
        "post",
        "/admin/forms",
        json!({
            "title": "Pesquisa de Satisfação",
            "description": "Conte o que achou.",
            "is_published": true,
            "fields": [
                question("name", "text", &["leftover"]),
                question("rating", "radio", &["Bom", "Ruim"]),
            ],
        }),
    )
    .acting_as(&user)
    .await
    .assert_redirect();

    let form = Form::first_where(Form::slug.eq("pesquisa-de-satisfacao"))
        .await?
        .expect("form was created");
    assert!(form.is_published);
    assert_eq!(form.fields.len(), 2);
    assert!(form.fields[0].options.is_empty());
    assert_eq!(form.fields[1].kind, FieldKind::Radio);
    assert_eq!(form.fields[1].options, ["Bom", "Ruim"]);

    Ok(())
}

#[laravel::test]
async fn forms_need_a_title_questions_and_options(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    json_body(&app, "post", "/admin/forms", json!({ "title": "", "fields": [] }))
        .acting_as(&user)
        .await
        .assert_redirect_back_with_errors(&["title", "fields"]);

    json_body(
        &app,
        "post",
        "/admin/forms",
        json!({ "title": "Pesquisa", "fields": [question("color", "select", &[]), question("color", "text", &[])] }),
    )
    .acting_as(&user)
    .await
    .assert_redirect_back_with_errors(&["fields.0.options", "fields.1.id"]);

    app.assert_database_count("forms", 0).await;

    Ok(())
}

#[laravel::test]
async fn admins_can_edit_and_reorder_questions(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let form = Form::factory().create().await?;
    let url = format!("/admin/forms/{}", form.id);

    json_body(
        &app,
        "put",
        &url,
        json!({
            "title": "Novo título",
            "is_published": false,
            "closes_at": "2030-01-31T21:00:00.000Z",
            "fields": [question("second", "textarea", &[]), question("first", "email", &[])],
        }),
    )
    .acting_as(&user)
    .await
    .assert_redirect_to(format!("{url}/edit"));

    let form = Form::find_or_fail(form.id).await?;
    assert_eq!(form.title, "Novo título");
    assert_eq!(form.closes_at, Some("2030-01-31T21:00:00Z".parse()?));
    let ids: Vec<&str> = form.fields.iter().map(|field| field.id.as_str()).collect();
    assert_eq!(ids, ["second", "first"]);

    Ok(())
}

#[laravel::test]
async fn admins_can_delete_a_form_and_its_responses(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let form = Form::factory().create().await?;
    FormResponse::factory().for_(FormResponse::form, &form).create().await?;

    app.delete(format!("/admin/forms/{}", form.id))
        .acting_as(&user)
        .await
        .assert_redirect_to("/admin/forms");

    app.assert_database_count("forms", 0).await;
    app.assert_database_count("form_responses", 0).await;

    Ok(())
}

#[laravel::test]
async fn admins_see_and_export_the_responses(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let fields: Vec<Field> = serde_json::from_value(json!([
        { "id": "name", "kind": "text", "label": "Nome", "help": null, "placeholder": null, "required": true, "options": [] },
        { "id": "topics", "kind": "checkbox", "label": "Assuntos", "help": null, "placeholder": null, "required": false, "options": ["A", "B"] },
    ]))?;
    let form = Form::factory().with_fields(fields).create().await?;
    let answers: Answers = serde_json::from_value(json!({ "name": "Ana \"Bia\"", "topics": ["A", "B"] }))?;
    FormResponse::factory()
        .for_(FormResponse::form, &form)
        .answers(answers)
        .create()
        .await?;

    app.get(format!("/admin/forms/{}", form.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Admin/Forms/Show")
        .has_count("responses", 1);

    app.get(format!("/admin/forms/{}/export", form.id))
        .acting_as(&user)
        .await
        .assert_download(&format!("{}-respostas.csv", form.slug))
        .assert_see("\"Enviado em\";\"Nome\";\"Assuntos\"")
        .assert_see("\"Ana \"\"Bia\"\"\";\"A, B\"");

    Ok(())
}

#[laravel::test]
async fn responses_can_only_be_deleted_through_their_own_form(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let form = Form::factory().create().await?;
    let other = Form::factory().create().await?;
    let response = FormResponse::factory().for_(FormResponse::form, &form).create().await?;

    app.delete(format!("/admin/forms/{}/form-responses/{}", other.id, response.id))
        .acting_as(&user)
        .await
        .assert_not_found();

    app.delete(format!("/admin/forms/{}/form-responses/{}", form.id, response.id))
        .acting_as(&user)
        .await
        .assert_redirect_to(format!("/admin/forms/{}", form.id));

    app.assert_database_count("form_responses", 0).await;

    Ok(())
}
