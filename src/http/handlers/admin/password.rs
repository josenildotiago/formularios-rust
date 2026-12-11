use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct NewPassword {
    #[validate(
        required.message("Informe a senha atual."),
        current_password.message("A senha atual está incorreta.")
    )]
    current_password: Password,
    #[validate(
        required.message("Informe a nova senha."),
        password.message("A senha precisa ter pelo menos 8 caracteres."),
        confirmed.message("A confirmação não confere com a senha.")
    )]
    password: Password,
}

pub async fn edit() -> Page {
    inertia::render("Admin/Password/Edit", props! {})
}

pub async fn update(auth: Auth<User>, Valid(input): Valid<NewPassword>) -> laravel::Result<Redirect> {
    auth.update_password(&input.password).await?;

    inertia::flash("toast", "Senha alterada.")?;

    Ok(redirect!(edit))
}
