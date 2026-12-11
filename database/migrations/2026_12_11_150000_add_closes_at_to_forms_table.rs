use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("forms", |table| {
            table.timestamp("closes_at").nullable();
        })
        .await
}
