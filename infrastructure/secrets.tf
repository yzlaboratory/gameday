# -----------------------------------------------------------------------------
# Instagram system user token. Generated manually in Meta Business Settings
# (System users → gameday → Generate token) and read at runtime by the Express
# app on the EC2. The token does not expire on a schedule, so there is no
# refresh Lambda; regenerate it in Business Settings if it is ever revoked or
# invalidated.
# -----------------------------------------------------------------------------

resource "aws_secretsmanager_secret" "ig_token" {
  name = "svthalexweiler/ig-access-token"
}

resource "aws_secretsmanager_secret_version" "ig_token" {
  secret_id     = aws_secretsmanager_secret.ig_token.id
  secret_string = var.ig_access_token

  lifecycle {
    ignore_changes = [secret_string]
  }
}
