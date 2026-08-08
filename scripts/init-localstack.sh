#!/bin/bash
# Creates the S3 bucket on LocalStack startup (runs via init hook)
awslocal s3 mb s3://${S3_BUCKET_NAME:-rms-uploads} 2>/dev/null || true
echo "S3 bucket '${S3_BUCKET_NAME:-rms-uploads}' ready."
