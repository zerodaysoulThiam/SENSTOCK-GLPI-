-- ============================================================
-- SENSTOCK ITSM — Base de données MySQL/MariaDB
-- Importez dans phpMyAdmin ou via CLI :
--   mysql -u root -p < database/senstock_mysql.sql
-- Testé sur : MySQL 8.0+, MariaDB 10.6+
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `senstock_itsm`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `senstock_itsm`;

-- ============================================================
-- TABLE: users (authentification)
-- ============================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id`                CHAR(36)     NOT NULL PRIMARY KEY,
  `email`             VARCHAR(255) NOT NULL UNIQUE,
  `password_hash`     VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
  `email_verified`    TINYINT(1)   NOT NULL DEFAULT 0,
  `email_verified_at` DATETIME     NULL,
  `last_sign_in_at`   DATETIME     NULL,
  `is_active`         TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: profiles
-- ============================================================
CREATE TABLE IF NOT EXISTS `profiles` (
  `id`         CHAR(36)     NOT NULL PRIMARY KEY,
  `user_id`    CHAR(36)     NOT NULL UNIQUE,
  `first_name` VARCHAR(100) NOT NULL DEFAULT '',
  `last_name`  VARCHAR(100) NOT NULL DEFAULT '',
  `email`      VARCHAR(255) NOT NULL,
  `department` VARCHAR(100) DEFAULT '',
  `phone`      VARCHAR(30)  DEFAULT '',
  `avatar_url` VARCHAR(500) DEFAULT '',
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_profiles_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: user_roles
-- ============================================================
CREATE TABLE IF NOT EXISTS `user_roles` (
  `id`          CHAR(36) NOT NULL PRIMARY KEY,
  `user_id`     CHAR(36) NOT NULL,
  `role`        ENUM('admin','manager_it','technicien','utilisateur') NOT NULL DEFAULT 'utilisateur',
  `assigned_by` CHAR(36) NULL,
  `assigned_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `uq_user_role` (`user_id`, `role`),
  INDEX `idx_roles_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: tickets
-- ============================================================
CREATE TABLE IF NOT EXISTS `tickets` (
  `id`                      CHAR(36)     NOT NULL PRIMARY KEY,
  `ticket_number`           INT UNSIGNED NOT NULL AUTO_INCREMENT UNIQUE,
  `requester_id`            CHAR(36)     NOT NULL,
  `assigned_to`             CHAR(36)     NULL,
  `category`                VARCHAR(100) NOT NULL,
  `sub_category`            VARCHAR(100) DEFAULT '',
  `priority`                ENUM('critical','high','normal','low') NOT NULL DEFAULT 'normal',
  `status`                  ENUM('open','assigned','in_progress','pending','resolved','closed','reopened') NOT NULL DEFAULT 'open',
  `subject`                 VARCHAR(500) NOT NULL,
  `description`             TEXT         NOT NULL,
  `attachments`             JSON         NULL,
  `department`              VARCHAR(100) DEFAULT '',
  `t0_created`              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `t1_assigned`             DATETIME     NULL,
  `t2_taken`                DATETIME     NULL,
  `t3_started`              DATETIME     NULL,
  `t4_resolved`             DATETIME     NULL,
  `t5_validated`            DATETIME     NULL,
  `t6_closed`               DATETIME     NULL,
  `sla_response_deadline`   DATETIME     NULL,
  `sla_resolution_deadline` DATETIME     NULL,
  `sla_breached`            TINYINT(1)   DEFAULT 0,
  `satisfaction_rating`     TINYINT      NULL,
  `satisfaction_comment`    TEXT         NULL,
  `resolution_note`         TEXT         NULL,
  `created_at`              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tickets_requester` FOREIGN KEY (`requester_id`) REFERENCES `users`(`id`),
  CONSTRAINT `fk_tickets_assigned`  FOREIGN KEY (`assigned_to`)  REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_tickets_status`    (`status`),
  INDEX `idx_tickets_priority`  (`priority`),
  INDEX `idx_tickets_requester` (`requester_id`),
  INDEX `idx_tickets_assigned`  (`assigned_to`),
  INDEX `idx_tickets_created`   (`t0_created`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: ticket_comments
-- ============================================================
CREATE TABLE IF NOT EXISTS `ticket_comments` (
  `id`          CHAR(36)   NOT NULL PRIMARY KEY,
  `ticket_id`   CHAR(36)   NOT NULL,
  `author_id`   CHAR(36)   NOT NULL,
  `content`     TEXT       NOT NULL,
  `is_internal` TINYINT(1) DEFAULT 0,
  `created_at`  DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_comments_ticket` FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comments_author` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`),
  INDEX `idx_comments_ticket` (`ticket_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: ticket_tasks
-- ============================================================
CREATE TABLE IF NOT EXISTS `ticket_tasks` (
  `id`                         CHAR(36)     NOT NULL PRIMARY KEY,
  `ticket_id`                  CHAR(36)     NOT NULL,
  `title`                      VARCHAR(500) NOT NULL,
  `description`                TEXT         DEFAULT '',
  `assigned_to`                CHAR(36)     NULL,
  `status`                     ENUM('todo','in_progress','done') NOT NULL DEFAULT 'todo',
  `estimated_duration_minutes` INT          NULL,
  `actual_duration_minutes`    INT          NULL,
  `due_date`                   DATETIME     NULL,
  `created_by`                 CHAR(36)     NOT NULL,
  `created_at`                 DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`                 DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tasks_ticket` FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON DELETE CASCADE,
  INDEX `idx_tasks_ticket` (`ticket_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: ticket_solutions
-- ============================================================
CREATE TABLE IF NOT EXISTS `ticket_solutions` (
  `id`            CHAR(36)  NOT NULL PRIMARY KEY,
  `ticket_id`     CHAR(36)  NOT NULL,
  `solution_type` ENUM('workaround','definitive','escalation') DEFAULT 'workaround',
  `content`       TEXT      NOT NULL,
  `kb_article_id` CHAR(36)  NULL,
  `save_to_kb`    TINYINT(1) DEFAULT 0,
  `created_by`    CHAR(36)  NOT NULL,
  `approved_by`   CHAR(36)  NULL,
  `approved_at`   DATETIME  NULL,
  `created_at`    DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_solutions_ticket` FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON DELETE CASCADE,
  INDEX `idx_solutions_ticket` (`ticket_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: assets
-- ============================================================
CREATE TABLE IF NOT EXISTS `assets` (
  `id`            CHAR(36)     NOT NULL PRIMARY KEY,
  `name`          VARCHAR(255) NOT NULL,
  `asset_type`    VARCHAR(100) NOT NULL,
  `serial_number` VARCHAR(100) UNIQUE NULL,
  `status`        ENUM('active','maintenance','retired','stock') NOT NULL DEFAULT 'stock',
  `assigned_to`   CHAR(36)     NULL,
  `location`      VARCHAR(255) DEFAULT '',
  `purchase_date` DATE         NULL,
  `warranty_end`  DATE         NULL,
  `notes`         TEXT         DEFAULT '',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_assets_user` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_assets_status` (`status`),
  INDEX `idx_assets_type`   (`asset_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: knowledge_articles
-- ============================================================
CREATE TABLE IF NOT EXISTS `knowledge_articles` (
  `id`           CHAR(36)     NOT NULL PRIMARY KEY,
  `title`        VARCHAR(500) NOT NULL,
  `content`      LONGTEXT     NOT NULL,
  `category`     VARCHAR(100) NOT NULL,
  `tags`         JSON         NULL,
  `author_id`    CHAR(36)     NOT NULL,
  `is_published` TINYINT(1)   DEFAULT 1,
  `views_count`  INT UNSIGNED DEFAULT 0,
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_kb_author` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`),
  INDEX `idx_kb_category`  (`category`),
  INDEX `idx_kb_published` (`is_published`),
  FULLTEXT INDEX `ft_kb_search` (`title`, `content`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS `notifications` (
  `id`         CHAR(36)     NOT NULL PRIMARY KEY,
  `user_id`    CHAR(36)     NOT NULL,
  `type`       ENUM('info','success','warning','error','ticket') NOT NULL DEFAULT 'info',
  `title`      VARCHAR(255) NOT NULL,
  `message`    TEXT         NOT NULL,
  `link`       VARCHAR(500) NULL,
  `is_read`    TINYINT(1)   NOT NULL DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_notif_user_id` (`user_id`),
  INDEX `idx_notif_is_read` (`is_read`),
  INDEX `idx_notif_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: email_send_log
-- ============================================================
CREATE TABLE IF NOT EXISTS `email_send_log` (
  `id`              CHAR(36)     NOT NULL PRIMARY KEY,
  `message_id`      VARCHAR(255) NULL,
  `template_name`   VARCHAR(100) NOT NULL,
  `recipient_email` VARCHAR(255) NOT NULL,
  `status`          ENUM('pending','sent','suppressed','failed','bounced','complained','dlq') NOT NULL,
  `error_message`   TEXT         NULL,
  `metadata`        JSON         NULL,
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_email_status`    (`status`),
  INDEX `idx_email_recipient` (`recipient_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: email_suppressions
-- ============================================================
CREATE TABLE IF NOT EXISTS `email_suppressions` (
  `id`         CHAR(36)     NOT NULL PRIMARY KEY,
  `email`      VARCHAR(255) NOT NULL UNIQUE,
  `reason`     ENUM('bounce','complaint','unsubscribe','manual') NOT NULL,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_suppression_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: audit_logs
-- ============================================================
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id`         CHAR(36)     NOT NULL PRIMARY KEY,
  `user_id`    CHAR(36)     NULL,
  `user_role`  VARCHAR(50)  NULL,
  `action`     VARCHAR(255) NOT NULL,
  `table_name` VARCHAR(100) NULL,
  `record_id`  VARCHAR(100) NULL,
  `old_value`  JSON         NULL,
  `new_value`  JSON         NULL,
  `ip_address` VARCHAR(45)  NULL,
  `user_agent` VARCHAR(500) NULL,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_audit_user`    (`user_id`),
  INDEX `idx_audit_action`  (`action`),
  INDEX `idx_audit_table`   (`table_name`),
  INDEX `idx_audit_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE: response_templates
-- ============================================================
CREATE TABLE IF NOT EXISTS `response_templates` (
  `id`         CHAR(36)     NOT NULL PRIMARY KEY,
  `title`      VARCHAR(255) NOT NULL,
  `content`    TEXT         NOT NULL,
  `category`   VARCHAR(100) DEFAULT '',
  `created_by` CHAR(36)     NOT NULL,
  `is_global`  TINYINT(1)   DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_templates_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`),
  INDEX `idx_templates_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TRIGGERS
-- ============================================================
DELIMITER //

DROP TRIGGER IF EXISTS `trg_ticket_sla_before_insert`//
CREATE TRIGGER `trg_ticket_sla_before_insert`
BEFORE INSERT ON `tickets`
FOR EACH ROW
BEGIN
  CASE NEW.priority
    WHEN 'critical' THEN
      SET NEW.sla_response_deadline   = DATE_ADD(NEW.t0_created, INTERVAL 15 MINUTE);
      SET NEW.sla_resolution_deadline = DATE_ADD(NEW.t0_created, INTERVAL 2 HOUR);
    WHEN 'high' THEN
      SET NEW.sla_response_deadline   = DATE_ADD(NEW.t0_created, INTERVAL 1 HOUR);
      SET NEW.sla_resolution_deadline = DATE_ADD(NEW.t0_created, INTERVAL 24 HOUR);
    WHEN 'normal' THEN
      SET NEW.sla_response_deadline   = DATE_ADD(NEW.t0_created, INTERVAL 24 HOUR);
      SET NEW.sla_resolution_deadline = DATE_ADD(NEW.t0_created, INTERVAL 48 HOUR);
    WHEN 'low' THEN
      SET NEW.sla_response_deadline   = DATE_ADD(NEW.t0_created, INTERVAL 48 HOUR);
      SET NEW.sla_resolution_deadline = DATE_ADD(NEW.t0_created, INTERVAL 168 HOUR);
  END CASE;
END//

DROP TRIGGER IF EXISTS `trg_ticket_timestamps`//
CREATE TRIGGER `trg_ticket_timestamps`
BEFORE UPDATE ON `tickets`
FOR EACH ROW
BEGIN
  IF OLD.assigned_to IS NULL AND NEW.assigned_to IS NOT NULL AND NEW.t1_assigned IS NULL THEN
    SET NEW.t1_assigned = NOW();
  END IF;
  IF OLD.status != 'assigned' AND NEW.status = 'assigned' AND NEW.t2_taken IS NULL THEN
    SET NEW.t2_taken = NOW();
  END IF;
  IF OLD.status != 'in_progress' AND NEW.status = 'in_progress' AND NEW.t3_started IS NULL THEN
    SET NEW.t3_started = NOW();
  END IF;
  IF OLD.status != 'resolved' AND NEW.status = 'resolved' AND NEW.t4_resolved IS NULL THEN
    SET NEW.t4_resolved = NOW();
  END IF;
  IF OLD.status != 'closed' AND NEW.status = 'closed' AND NEW.t5_validated IS NULL THEN
    SET NEW.t5_validated = NOW();
    SET NEW.t6_closed    = DATE_ADD(NOW(), INTERVAL 30 DAY);
  END IF;
  IF NEW.sla_resolution_deadline IS NOT NULL AND NOW() > NEW.sla_resolution_deadline
     AND NEW.status NOT IN ('resolved','closed') THEN
    SET NEW.sla_breached = 1;
  END IF;
END//

DROP TRIGGER IF EXISTS `trg_notify_new_ticket`//
CREATE TRIGGER `trg_notify_new_ticket`
AFTER INSERT ON `tickets`
FOR EACH ROW
BEGIN
  INSERT INTO `notifications` (`id`, `user_id`, `type`, `title`, `message`, `link`)
  SELECT UUID(), ur.user_id, 'ticket',
         CONCAT('Nouveau ticket #', NEW.ticket_number),
         CONCAT('"', NEW.subject, '" — Priorité: ', NEW.priority),
         CONCAT('/tickets/', NEW.id)
  FROM `user_roles` ur
  WHERE ur.role IN ('admin','manager_it')
    AND ur.user_id != NEW.requester_id;
END//

DROP TRIGGER IF EXISTS `trg_notify_ticket_update`//
CREATE TRIGGER `trg_notify_ticket_update`
AFTER UPDATE ON `tickets`
FOR EACH ROW
BEGIN
  DECLARE ticket_link VARCHAR(500);
  SET ticket_link = CONCAT('/tickets/', NEW.id);

  -- Assignement
  IF (OLD.assigned_to IS NULL OR OLD.assigned_to != NEW.assigned_to) AND NEW.assigned_to IS NOT NULL THEN
    INSERT INTO `notifications` (`id`,`user_id`,`type`,`title`,`message`,`link`)
    VALUES (UUID(), NEW.assigned_to, 'ticket',
            CONCAT('Ticket #', NEW.ticket_number, ' assigné'),
            CONCAT('Le ticket "', NEW.subject, '" vous a été assigné.'), ticket_link);
    IF NEW.requester_id != NEW.assigned_to THEN
      INSERT INTO `notifications` (`id`,`user_id`,`type`,`title`,`message`,`link`)
      VALUES (UUID(), NEW.requester_id, 'info',
              CONCAT('Ticket #', NEW.ticket_number, ' pris en charge'),
              CONCAT('Votre ticket "', NEW.subject, '" a été assigné à un technicien.'), ticket_link);
    END IF;
  END IF;

  -- Changement de statut
  IF OLD.status != NEW.status THEN
    INSERT INTO `notifications` (`id`,`user_id`,`type`,`title`,`message`,`link`)
    VALUES (UUID(), NEW.requester_id,
            CASE WHEN NEW.status IN ('resolved','closed') THEN 'success'
                 WHEN NEW.status = 'reopened'             THEN 'warning' ELSE 'info' END,
            CONCAT('Ticket #', NEW.ticket_number, ' — ', NEW.status),
            CONCAT('"', NEW.subject, '" : ', OLD.status, ' -> ', NEW.status),
            ticket_link);
  END IF;

  -- SLA dépassé
  IF OLD.sla_breached = 0 AND NEW.sla_breached = 1 AND NEW.assigned_to IS NOT NULL THEN
    INSERT INTO `notifications` (`id`,`user_id`,`type`,`title`,`message`,`link`)
    VALUES (UUID(), NEW.assigned_to, 'error',
            CONCAT('SLA depasse — Ticket #', NEW.ticket_number),
            CONCAT('"', NEW.subject, '" a depasse son SLA !'), ticket_link);
  END IF;
END//

DROP TRIGGER IF EXISTS `trg_notify_new_comment`//
CREATE TRIGGER `trg_notify_new_comment`
AFTER INSERT ON `ticket_comments`
FOR EACH ROW
BEGIN
  DECLARE v_requester CHAR(36);
  DECLARE v_assigned  CHAR(36);
  DECLARE v_subject   VARCHAR(500);
  DECLARE v_ticket_num INT;
  SELECT requester_id, assigned_to, subject, ticket_number
  INTO v_requester, v_assigned, v_subject, v_ticket_num
  FROM tickets WHERE id = NEW.ticket_id;

  IF v_requester != NEW.author_id THEN
    INSERT INTO `notifications` (`id`,`user_id`,`type`,`title`,`message`,`link`)
    VALUES (UUID(), v_requester, 'info',
            CONCAT('Nouveau commentaire — Ticket #', v_ticket_num),
            LEFT(NEW.content, 120), CONCAT('/tickets/', NEW.ticket_id));
  END IF;
  IF v_assigned IS NOT NULL AND v_assigned != NEW.author_id AND v_assigned != v_requester THEN
    INSERT INTO `notifications` (`id`,`user_id`,`type`,`title`,`message`,`link`)
    VALUES (UUID(), v_assigned, 'info',
            CONCAT('Nouveau commentaire — Ticket #', v_ticket_num),
            LEFT(NEW.content, 120), CONCAT('/tickets/', NEW.ticket_id));
  END IF;
END//

DELIMITER ;

-- ============================================================
-- VUES UTILES
-- ============================================================
CREATE OR REPLACE VIEW `v_tickets_full` AS
SELECT t.*,
  CONCAT(rp.first_name,' ',rp.last_name) AS requester_name,
  rp.email                               AS requester_email,
  rp.department                          AS requester_department,
  CONCAT(ap.first_name,' ',ap.last_name) AS assignee_name,
  ap.email                               AS assignee_email,
  TIMESTAMPDIFF(MINUTE, t.t0_created, COALESCE(t.t4_resolved, NOW())) AS resolution_minutes
FROM `tickets` t
LEFT JOIN `profiles` rp ON rp.user_id = t.requester_id
LEFT JOIN `profiles` ap ON ap.user_id = t.assigned_to;

CREATE OR REPLACE VIEW `v_tech_stats` AS
SELECT
  p.user_id,
  CONCAT(p.first_name,' ',p.last_name) AS tech_name,
  COUNT(t.id)                          AS total_assigned,
  SUM(t.status IN ('resolved','closed')) AS resolved,
  SUM(t.sla_breached = 1)              AS sla_breaches,
  AVG(CASE WHEN t.t4_resolved IS NOT NULL
           THEN TIMESTAMPDIFF(MINUTE, t.t0_created, t.t4_resolved) END) AS avg_resolution_minutes
FROM `profiles` p
JOIN `user_roles` ur ON ur.user_id = p.user_id AND ur.role = 'technicien'
LEFT JOIN `tickets` t ON t.assigned_to = p.user_id
GROUP BY p.user_id, p.first_name, p.last_name;

-- ============================================================
-- COMPTE ADMIN PAR DEFAUT
-- !!! IMPORTANT : Changez le mot de passe immediatement !!!
-- Email: admin@senstock.sn  |  Password: voir documentation
-- ============================================================
INSERT IGNORE INTO `users`
  (`id`, `email`, `password_hash`, `email_verified`, `is_active`)
VALUES
  ('00000000-0000-0000-0000-000000000001',
   'admin@senstock.sn',
   '$2y$12$CHANGE_THIS_HASH_IMMEDIATELY',
   1, 1);

INSERT IGNORE INTO `profiles`
  (`id`, `user_id`, `first_name`, `last_name`, `email`)
VALUES
  ('00000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001',
   'Super', 'Admin', 'admin@senstock.sn');

INSERT IGNORE INTO `user_roles`
  (`id`, `user_id`, `role`)
VALUES
  ('00000000-0000-0000-0000-000000000003',
   '00000000-0000-0000-0000-000000000001',
   'admin');

SET FOREIGN_KEY_CHECKS = 1;

-- Verification: SHOW TABLES;
-- SHOW TRIGGERS;
