use laravel::http::Download;
use laravel::prelude::*;
use serde_json::Value;

use crate::models::{Form, FormResponse};

const TIMEZONE: &str = "America/Sao_Paulo";

pub async fn show(form: Form) -> laravel::Result<Download> {
    let responses = form.responses().order_by(FormResponse::id.asc()).get().await?;

    // A BOM and semicolons let Excel in pt-BR open the file with accents and columns intact...
    let mut csv = String::from("\u{feff}");

    let header = std::iter::once("Enviado em".to_owned()).chain(form.fields.iter().map(|field| field.label.clone()));
    push_row(&mut csv, header);

    for response in &responses {
        let sent_at = response
            .created_at
            .in_tz(TIMEZONE)?
            .format("%d/%m/%Y %H:%M")
            .to_string();
        let answers = form.fields.iter().map(|field| match response.answers.get(&field.id) {
            Some(Value::String(text)) => text.clone(),
            Some(Value::Array(items)) => items.iter().filter_map(Value::as_str).collect::<Vec<_>>().join(", "),
            _ => String::new(),
        });

        push_row(&mut csv, std::iter::once(sent_at).chain(answers));
    }

    Ok(Download::new(format!("{}-respostas.csv", form.slug), csv))
}

fn push_row(csv: &mut String, cells: impl Iterator<Item = String>) {
    let row: Vec<String> = cells.map(|cell| format!("\"{}\"", cell.replace('"', "\"\""))).collect();

    csv.push_str(&row.join(";"));
    csv.push_str("\r\n");
}
