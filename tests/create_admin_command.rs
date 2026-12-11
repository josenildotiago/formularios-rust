use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn it_creates_a_super_admin_who_can_log_in(app: Application) -> laravel::Result<()> {
    app.command_args([
        "admin:create",
        "Ana@Example.com",
        "--name",
        "Ana",
        "--password",
        "secret-123",
        "--super",
    ])
    .await
    .assert_successful();

    let user = User::first_where(User::email.eq("ana@example.com"))
        .await?
        .expect("admin was created");
    assert_eq!(user.name, "Ana");
    assert!(user.is_super_admin);

    app.post("/login")
        .form([("email", "ana@example.com"), ("password", "secret-123")])
        .await
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test]
async fn it_rejects_short_passwords(app: Application) {
    app.command_args(["admin:create", "ana@example.com", "--password", "123"])
        .await
        .assert_failed();

    app.assert_database_count("users", 0).await;
}
