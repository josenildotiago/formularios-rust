use app::models::User;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn only_super_admins_can_manage_admins(app: Application) -> laravel::Result<()> {
    let admin = User::factory().create().await?;
    let other = User::factory().create().await?;

    app.get("/admin/users").acting_as(&admin).await.assert_forbidden();
    app.post("/admin/users")
        .acting_as(&admin)
        .form([
            ("name", "Ana"),
            ("email", "ana@example.com"),
            ("password", "secret-123"),
            ("password_confirmation", "secret-123"),
        ])
        .await
        .assert_forbidden();
    app.delete(format!("/admin/users/{}", other.id))
        .acting_as(&admin)
        .await
        .assert_forbidden();

    app.assert_database_count("users", 2).await;

    Ok(())
}

#[laravel::test]
async fn super_admins_see_every_admin(app: Application) -> laravel::Result<()> {
    let boss = User::factory().super_admin().create().await?;
    User::factory().create().await?;

    app.get("/admin/users")
        .acting_as(&boss)
        .await
        .assert_inertia()
        .component("Admin/Users/Index")
        .has_count("admins", 2)
        .missing("admins.0.password")
        .equals("currentId", boss.id);

    Ok(())
}

#[laravel::test]
async fn super_admins_can_create_an_admin_who_can_log_in(app: Application) -> laravel::Result<()> {
    let boss = User::factory().super_admin().create().await?;

    app.post("/admin/users")
        .acting_as(&boss)
        .form([
            ("name", "Ana"),
            ("email", "Ana@Example.com"),
            ("password", "secret-123"),
            ("password_confirmation", "secret-123"),
        ])
        .await
        .assert_redirect_to("/admin/users");

    let ana = User::first_where(User::email.eq("ana@example.com"))
        .await?
        .expect("admin was created");
    assert!(!ana.is_super_admin);

    app.post("/login")
        .form([("email", "ana@example.com"), ("password", "secret-123")])
        .await
        .assert_authenticated_as(&ana);

    Ok(())
}

#[laravel::test]
async fn new_admins_need_a_unique_email_and_a_confirmed_password(app: Application) -> laravel::Result<()> {
    let boss = User::factory().super_admin().create().await?;

    app.post("/admin/users")
        .acting_as(&boss)
        .from("/admin/users/create")
        .form([
            ("name", "Ana"),
            ("email", boss.email.as_str()),
            ("password", "short"),
            ("password_confirmation", "other"),
        ])
        .await
        .assert_redirect_back_with_errors(&["email", "password"]);

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn super_admins_can_edit_another_admin(app: Application) -> laravel::Result<()> {
    let boss = User::factory().super_admin().create().await?;
    let admin = User::factory().create().await?;

    app.put(format!("/admin/users/{}", admin.id))
        .acting_as(&boss)
        .form([
            ("name", "Novo nome"),
            ("email", admin.email.as_str()),
            ("password", "nova-senha-1"),
            ("password_confirmation", "nova-senha-1"),
            ("is_super_admin", "1"),
        ])
        .await
        .assert_redirect_to("/admin/users");

    let admin = User::find_or_fail(admin.id).await?;
    assert_eq!(admin.name, "Novo nome");
    assert!(admin.is_super_admin);

    app.post("/login")
        .form([("email", admin.email.as_str()), ("password", "nova-senha-1")])
        .await
        .assert_authenticated_as(&admin);

    Ok(())
}

#[laravel::test]
async fn super_admins_cannot_demote_or_delete_themselves(app: Application) -> laravel::Result<()> {
    let boss = User::factory().super_admin().create().await?;

    app.put(format!("/admin/users/{}", boss.id))
        .acting_as(&boss)
        .from(&format!("/admin/users/{}/edit", boss.id))
        .form([("name", "Chefe"), ("email", boss.email.as_str())])
        .await
        .assert_redirect_back_with_errors(&["is_super_admin"]);

    app.delete(format!("/admin/users/{}", boss.id))
        .acting_as(&boss)
        .await
        .assert_forbidden();

    assert!(User::find_or_fail(boss.id).await?.is_super_admin);

    Ok(())
}

#[laravel::test]
async fn super_admins_can_delete_another_admin(app: Application) -> laravel::Result<()> {
    let boss = User::factory().super_admin().create().await?;
    let admin = User::factory().create().await?;

    app.delete(format!("/admin/users/{}", admin.id))
        .acting_as(&boss)
        .await
        .assert_redirect_to("/admin/users");

    app.assert_model_missing(&admin).await;

    Ok(())
}

#[laravel::test]
async fn admins_can_change_their_own_password(app: Application) -> laravel::Result<()> {
    let admin = create!(User::factory() { password: "senha-antiga" }).await?;

    app.put("/admin/password")
        .acting_as(&admin)
        .from("/admin/password/edit")
        .form([
            ("current_password", "errada"),
            ("password", "senha-nova-1"),
            ("password_confirmation", "senha-nova-1"),
        ])
        .await
        .assert_redirect_back_with_errors(&["current_password"]);

    app.put("/admin/password")
        .acting_as(&admin)
        .form([
            ("current_password", "senha-antiga"),
            ("password", "senha-nova-1"),
            ("password_confirmation", "senha-nova-1"),
        ])
        .await
        .assert_redirect_to("/admin/password/edit");

    app.post("/login")
        .form([("email", admin.email.as_str()), ("password", "senha-nova-1")])
        .await
        .assert_authenticated_as(&admin);

    Ok(())
}
