# Deploying The Lilac Project on AWS (CloudFormation)

This guide walks you through deploying the complete **live backend + frontend** of **The Lilac Project** to your AWS account using the included CloudFormation template (`infrastructure/cloudformation.yaml`).

---

## Architecture Provisioned

| Layer | AWS Service | Purpose |
| :--- | :--- | :--- |
| **Edge & Static Hosting** | Amazon CloudFront + S3 (OAC) | Serves the built Vite frontend and approved `/media/*` prints over HTTPS with strict security headers (HSTS, CSP, `nosniff`). |
| **Anonymous Upload Quarantine** | Private S3 Staging Bucket | Holds newly submitted EXIF-stripped JPEGs via 120-second presigned PUT URLs. Zero public access; unapproved files auto-expire after 14 days. |
| **Metadata Store** | Amazon DynamoDB | Stores Polaroid quotes, typography styles, chapters, 18+ attestation flags, and moderation status (`pending` → `curated`). |
| **Serverless API** | API Gateway HTTP API + Lambda | Handles `GET /gallery`, `POST /submissions/presign`, and Cognito-protected curator moderation routes with rate throttling. |
| **Curator Authentication** | Amazon Cognito User Pool | Admin-only user pool (`AllowAdminCreateUserOnly: true`) so only curators you explicitly create can approve or reject portraits. |

---

## Prerequisites

1. **AWS CLI v2** installed and authenticated (`aws configure` or SSO profile).
2. **Node.js 20+** and `npm` installed locally.

---

## Step 1 — Deploy the AWS CloudFormation Stack

From the project root directory, run:

```bash
aws cloudformation deploy \
  --template-file infrastructure/cloudformation.yaml \
  --stack-name lilac-project-prod \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides EnvironmentName=prod
```

Once complete, print the stack outputs—you will need them in the next steps:

```bash
aws cloudformation describe-stacks \
  --stack-name lilac-project-prod \
  --query "Stacks[0].Outputs[*].[OutputKey,OutputValue]" \
  --output table
```

Note down:
- `CloudFrontURL` (e.g., `https://d1234abcdef.cloudfront.net`)
- `CloudFrontDomain`
- `CloudFrontDistributionId`
- `FrontendBucketName`
- `ApiEndpoint`
- `CognitoUserPoolId`
- `CognitoClientId`
- `AwsRegion`

---

## Step 2 — Lock CORS to Your Live Origin

Update the stack's `AllowedOrigin` parameter so S3 presigned uploads and API Gateway strictly trust your live `CloudFrontURL` (or your custom domain once attached):

```bash
aws cloudformation deploy \
  --template-file infrastructure/cloudformation.yaml \
  --stack-name lilac-project-prod \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
    EnvironmentName=prod \
    AllowedOrigin="https://YOUR_CLOUDFRONT_DOMAIN"
```

---

## Step 3 — Create Your Curator Account in Cognito

Public self-registration is disabled. Create your curator login using the `CognitoUserPoolId` from Step 1:

```bash
aws cognito-idp admin-create-user \
  --user-pool-id YOUR_COGNITO_USER_POOL_ID \
  --username curator@yourdomain.com \
  --user-attributes Name=email,Value=curator@yourdomain.com Name=email_verified,Value=true \
  --message-action SUPPRESS

aws cognito-idp admin-set-user-password \
  --user-pool-id YOUR_COGNITO_USER_POOL_ID \
  --username curator@yourdomain.com \
  --password "ChooseAStrongPassword123!" \
  --permanent
```

> Password requirements: at least 12 characters with uppercase, lowercase, number, and symbol.

---

## Step 4 — Build the Live Frontend

Create a `.env.production` file in the project root (do **not** commit this file if customized for private staging) using your outputs from Step 1:

```bash
VITE_AWS_API_ENDPOINT="https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com"
VITE_CLOUDFRONT_DOMAIN="YOUR_CLOUDFRONT_DOMAIN"
VITE_COGNITO_CLIENT_ID="YOUR_COGNITO_CLIENT_ID"
VITE_AWS_REGION="us-east-1"
```

Install dependencies and build the static bundle:

```bash
npm install
npm run build
```

---

## Step 5 — Publish Frontend to S3 & Invalidate CloudFront

Upload the built `dist/` folder to the private Frontend S3 bucket and refresh the CloudFront edge cache:

```bash
aws s3 sync dist/ s3://YOUR_FRONTEND_BUCKET_NAME --delete

aws cloudfront create-invalidation \
  --distribution-id YOUR_CLOUDFRONT_DISTRIBUTION_ID \
  --paths "/*"
```

Visit your `CloudFrontURL`:
1. Anonymous visitors can now submit 18+ self-portraits with custom Polaroid quotes—EXIF/GPS metadata is stripped in-browser and uploaded directly to the encrypted S3 staging bucket.
2. Click **Curator Access** in the site footer, sign in with the Cognito credentials from Step 3, review pending submissions, and click **Approve to Live Gallery** to promote a print to CloudFront.

---

## Optional: Using a Custom Domain

1. Request a free TLS certificate in **AWS Certificate Manager (ACM)** in `us-east-1`.
2. Attach the certificate and your domain alias (`thelilacproject.com`) to the CloudFront Distribution.
3. Point your Route 53 (or DNS provider) `A` / `ALIAS` record to the CloudFront domain.
4. Re-run Step 2 with `AllowedOrigin="https://thelilacproject.com"`.
