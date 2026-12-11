use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{User, UserPolicy};

#[laravel::input]
#[validate(authorize(UserPolicy::manage))]
pub struct NewAdmin {
    #[validate(required.message("Informe o nome."), max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(
        required.message("Informe o e-mail."),
        email.message("Informe um e-mail válido."),
        unique(User::email).message("Já existe um administrador com esse e-mail.")
    )]
    email: String,
    #[validate(
        required.message("Informe a senha."),
        password.message("A senha precisa ter pelo menos 8 caracteres."),
        confirmed.message("A confirmação não confere com a senha.")
    )]
    password: Password,
    #[serde(default)]
    is_super_admin: bool,
}

#[laravel::input]
#[validate(authorize(UserPolicy::manage))]
pub struct AdminChanges {
    #[validate(required.message("Informe o nome."), max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(
        required.message("Informe o e-mail."),
        email.message("Informe um e-mail válido."),
        unique(User::email, ignore = route("user")).message("Já existe um administrador com esse e-mail.")
    )]
    email: String,
    #[validate(
        password.message("A senha precisa ter pelo menos 8 caracteres."),
        confirmed.message("A confirmação não confere com a senha.")
    )]
    password: Option<Password>,
    #[serde(default)]
    is_super_admin: bool,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::manage, ()).await?;

    let admins = User::query().order_by(User::name.asc()).get().await?;

    Ok(inertia::render(
        "Admin/Users/Index",
        props! { admins, currentId => user.id },
    ))
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::manage, ()).await?;

    Ok(inertia::render("Admin/Users/Create", props! {}))
}

pub async fn store(Valid(input): Valid<NewAdmin>) -> laravel::Result<Redirect> {
    create!(User {
        name: &input.name,
        email: &input.email,
        password: &input.password,
        email_verified_at: laravel::now(),
        is_super_admin: input.is_super_admin,
    })
    .await?;

    inertia::flash("toast", "Administrador criado.")?;

    Ok(redirect!(index))
}

pub async fn edit(Authenticated(user): Authenticated<User>, admin: User) -> laravel::Result<Page> {
    user.authorize(UserPolicy::manage, ()).await?;

    let is_self = user.id == admin.id;

    Ok(inertia::render("Admin/Users/Edit", props! { admin, isSelf => is_self }))
}

pub async fn update(auth: Auth<User>, mut admin: User, Valid(input): Valid<AdminChanges>) -> laravel::Result<Redirect> {
    let is_self = auth.id().await? == Some(admin.id);

    if is_self && !input.is_super_admin {
        invalid!(is_super_admin => "Você não pode remover o seu próprio acesso de super admin.");
    }

    update!(admin {
        name: &input.name,
        email: &input.email,
        is_super_admin: input.is_super_admin,
    })
    .await?;

    if let Some(password) = &input.password {
        if is_self {
            auth.update_password(password).await?;
        } else {
            update!(admin { password }).await?;
        }
    }

    inertia::flash("toast", "Administrador atualizado.")?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, admin: User) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::delete, &admin).await?;

    admin.delete().await?;

    inertia::flash("toast", "Administrador excluído.")?;

    Ok(redirect!(index))
}
