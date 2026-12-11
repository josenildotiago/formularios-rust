use laravel::db::Json;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Answers, Form};

#[model]
pub struct FormResponse {
    pub id: u64,
    pub form_id: u64,
    pub answers: Json<Answers>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub form: BelongsTo<Form>,
}

#[factory(FormResponse)]
pub struct FormResponseFactory;

impl FormResponseFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<FormResponse> {
        create!(FormResponse {
            form: Form::factory(),
            answers: Json(Answers::new()),
        })
    }

    pub fn answers(self, answers: Answers) -> Self {
        self.state(move |response, _| response.answers(Json(answers.clone())))
    }
}
