# DNS records are managed at the registrar (Porkbun), not Route53 — the
# svthalexweiler.de zone does not live in this account. The `domain_names`
# list would have been used by the removed `aws_route53_record` resources;
# keeping it documented here makes the Porkbun cutover checklist explicit.
variable "domain_names" {
  description = "Hostnames that must be pointed at aws_eip.app at the Porkbun DNS panel"
  type        = list(string)
  default     = ["svthalexweiler.de", "www.svthalexweiler.de"]
}

variable "github_repo" {
  description = "GitHub repository in format owner/repo"
  type        = string
  default     = "yzlaboratory/gameday"
}

variable "github_repo_id" {
  description = "Immutable GitHub OIDC subject for the repo in format owner@owner_id/repo@repo_id (the form GitHub's token sub claim uses after a repo rename)"
  type        = string
  default     = "yzlaboratory@133766607/gameday@924667373"
}

variable "ig_access_token" {
  description = "Bootstrap Instagram Graph API long-lived access token (rotated by the refresh Lambda)"
  type        = string
  sensitive   = true
  default     = "placeholder"
}

variable "alert_email" {
  description = "Optional email address subscribed to the ops alerts SNS topic (e.g. token refresh failures)"
  type        = string
  default     = ""
}

variable "app_ami_id" {
  description = "Pinned Amazon Linux 2023 ARM64 AMI ID for the app host (bump deliberately to re-image; avoids drift when newer AL2023 AMIs are published)"
  type        = string
  default     = "ami-03432a16e4a58e805"
}

variable "instance_type" {
  description = "EC2 instance type for the app host"
  type        = string
  default     = "t4g.small"
}

variable "app_data_volume_size_gb" {
  description = "Size in GB of the EBS data volume mounted at /var/lib/gameday"
  type        = number
  default     = 20
}

variable "root_volume_size_gb" {
  description = "Size in GB of the root EBS volume"
  type        = number
  default     = 16
}

variable "backup_bucket_name" {
  description = "S3 bucket name for SQLite weekly snapshots (ADR 0007)"
  type        = string
  default     = "svthalexweiler-sqlite-backups"
}
