use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("forms", |table| {
            table.id();
            table.string("title");
            table.string("slug").unique();
            table.text("description").nullable();
            table.text("success_message").nullable();
            table.json("fields").default("[]");
            table.boolean("is_published").default(false);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("form_responses", |table| {
            table.id();
            table.foreign_id("form_id").constrained().cascade_on_delete();
            table.json("answers");
            table.timestamps();

            table.index(["form_id", "created_at"]);
        })
        .await
}
