import { S3Client } from "@aws-sdk/client-s3";
import { env } from "./env.js";

const sharedConfig = {
  region: env.S3_REGION,
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  },
};

export const s3Internal = new S3Client({
  ...sharedConfig,
  endpoint: env.S3_ENDPOINT,
});

export const s3Signer = new S3Client({
  ...sharedConfig,
  endpoint: env.S3_PUBLIC_ENDPOINT ?? env.S3_ENDPOINT,
});
