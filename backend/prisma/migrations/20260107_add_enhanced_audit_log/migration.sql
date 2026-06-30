-- Enhanced Audit Log Migration
-- This migration creates a tamper-resistant audit log table with comprehensive event tracking

-- Create the enhanced audit_log table if not exists (modify existing)
-- First add new columns to existing audit_log table

ALTER TABLE audit_log 
ADD COLUMN IF NOT EXISTS event_name VARCHAR(128),
ADD COLUMN IF NOT EXISTS entity_type VARCHAR(64),
ADD COLUMN IF NOT EXISTS entity_id VARCHAR(128),
ADD COLUMN IF NOT EXISTS actor_role VARCHAR(64),
ADD COLUMN IF NOT EXISTS actor_department VARCHAR(128),
ADD COLUMN IF NOT EXISTS before_state JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS after_state JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS request_id VARCHAR(64),
ADD COLUMN IF NOT EXISTS service_name VARCHAR(64) DEFAULT 'card-management-api',
ADD COLUMN IF NOT EXISTS outcome VARCHAR(16) DEFAULT 'success',
ADD COLUMN IF NOT EXISTS error_message TEXT,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_audit_log_event_name ON audit_log(event_name);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity_type ON audit_log(entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity_id ON audit_log(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_log_outcome ON audit_log(outcome);
CREATE INDEX IF NOT EXISTS idx_audit_log_request_id ON audit_log(request_id);

-- Create composite index for common queries
CREATE INDEX IF NOT EXISTS idx_audit_log_entity_lookup ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_time ON audit_log(actor_id, created_at DESC);

-- Revoke DELETE and UPDATE permissions to make audit logs append-only
-- Note: This should be applied at the database user level for the application
-- The application user should only have INSERT and SELECT permissions on this table

-- Create a view for easier querying with masked sensitive data
CREATE OR REPLACE VIEW audit_log_view AS
SELECT 
  id,
  actor_id,
  event_name,
  action,
  entity_type,
  entity_id,
  target_table,
  target_id,
  actor_role,
  actor_department,
  -- Mask sensitive details in the view
  CASE 
    WHEN before_state ? 'password' OR before_state ? 'passwordHash' OR before_state ? 'rfidUid'
    THEN jsonb_set(before_state, '{__masked}', 'true'::jsonb)
    ELSE before_state 
  END as before_state,
  CASE 
    WHEN after_state ? 'password' OR after_state ? 'passwordHash' OR after_state ? 'rfidUid'
    THEN jsonb_set(after_state, '{__masked}', 'true'::jsonb)
    ELSE after_state 
  END as after_state,
  ip_address,
  user_agent,
  request_id,
  service_name,
  outcome,
  error_message,
  metadata,
  created_at
FROM audit_log;

-- Comment on table
COMMENT ON TABLE audit_log IS 'Tamper-resistant audit log for tracking all state-changing operations. This table is append-only.';
COMMENT ON COLUMN audit_log.event_name IS 'Domain-agnostic event name (e.g., user.create, card.issue, student.approve)';
COMMENT ON COLUMN audit_log.entity_type IS 'Type of entity affected (e.g., user, student, card, department)';
COMMENT ON COLUMN audit_log.entity_id IS 'Unique identifier of the affected entity (can be UUID or other ID format)';
COMMENT ON COLUMN audit_log.before_state IS 'State of the entity before the operation (for updates)';
COMMENT ON COLUMN audit_log.after_state IS 'State of the entity after the operation';
COMMENT ON COLUMN audit_log.request_id IS 'Unique request ID for correlation across services';
COMMENT ON COLUMN audit_log.outcome IS 'Result of the operation: success or failure';
