terraform {
  required_version = ">= 1.5"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket         = "svthalexweiler-terraform-state"
    key            = "website/terraform.tfstate"
    region         = "eu-central-1"
    dynamodb_table = "svthalexweiler-terraform-locks"
    encrypt        = true
  }
}

provider "aws" {
  region = "eu-central-1"

  default_tags {
    tags = {
      Project = "svthalexweiler"
      Managed = "terraform"
    }
  }
}

data "aws_availability_zones" "available" {
  state = "available"
}
