ALTER TABLE "subscription_payments"
ADD COLUMN "plan_id" UUID;

ALTER TABLE "subscription_payments"
ADD CONSTRAINT "subscription_payments_plan_id_fkey"
FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

CREATE INDEX "idx_subscription_payments_plan_id"
ON "subscription_payments"("plan_id");
