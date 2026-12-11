use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;
use laravel::routing::{Action, resource};

use crate::http::handlers::admin::{forms, password, users};
use crate::http::handlers::{form_responses, forms as public_forms, sessions};

pub fn routes(route: &mut Router) {
    route.get("/", public_forms::index);
    route.get("/formularios/{form:slug}", public_forms::show);
    route.post("/formularios/{form:slug}/respostas", form_responses::store);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
    });

    route.post("/logout", sessions::destroy).middleware(Authenticate);

    route.prefix("/admin").middleware(Authenticate).group(|route| {
        route.redirect("/", "/admin/forms");

        resource!(forms);
        resource!(forms::form_responses::{destroy}).scope_bindings();
        route.get("/forms/{form}/export", forms::exports::show);

        resource!(users).except([Action::Show]);
        resource!(password::{edit, update}).single();
    });

    route.fallback(async || laravel::abort(404));
}
