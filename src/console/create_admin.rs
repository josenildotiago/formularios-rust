use laravel::console::{Console, command};
use laravel::model::{create, update};

use crate::models::User;

const MIN_PASSWORD_LENGTH: usize = 8;

/// Create a panel administrator, or update the password of an existing one.
#[command("admin:create")]
pub async fn create_admin(
    /// The administrator's email address.
    email: String,
    /// The name shown in the panel.
    #[arg(long, default_value = "Administrador")]
    name: String,
    /// The password; asked for interactively when left out.
    #[arg(long)]
    password: Option<String>,
    /// Make the administrator a super admin.
    #[arg(long = "super")]
    super_admin: bool,
    console: &mut Console,
) -> laravel::Result<u8> {
    let email = email.trim().to_lowercase();

    let password = match password {
        Some(password) => password,
        None => {
            console
                .password("Senha")
                .required(true)
                .validate(|password: &String| {
                    if password.chars().count() >= MIN_PASSWORD_LENGTH {
                        Ok(())
                    } else {
                        Err("Use pelo menos 8 caracteres.")
                    }
                })
                .await?
        }
    };

    if password.chars().count() < MIN_PASSWORD_LENGTH {
        console.error("A senha precisa ter pelo menos 8 caracteres.");

        return Ok(1);
    }

    match User::first_where(User::email.eq(&email)).await? {
        Some(mut user) => {
            update!(user {
                name: &name,
                password: &password,
                is_super_admin: super_admin
            })
            .await?;
            console.success(format!("Administrador `{email}` atualizado."));
        }
        None => {
            create!(User {
                name: &name,
                email: &email,
                password: &password,
                email_verified_at: laravel::now(),
                is_super_admin: super_admin,
            })
            .await?;
            console.success(format!("Administrador `{email}` criado."));
        }
    }

    Ok(0)
}
