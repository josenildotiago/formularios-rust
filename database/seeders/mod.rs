use laravel::db::seeder;
use laravel::model::create;

use crate::models::User;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    create!(User::factory() {
        name: "Administrador",
        email: "admin@example.com",
        password: "password",
    })
    .await?;

    Ok(())
}
