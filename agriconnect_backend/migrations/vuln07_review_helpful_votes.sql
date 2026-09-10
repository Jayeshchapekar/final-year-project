-- VULN-07 Migration: review_helpful_votes table
-- Applied automatically by Python migration script on 2026-09-10
-- If auto-migration was skipped, run this SQL manually against your agriconnect database.
CREATE TABLE IF NOT EXISTS review_helpful_votes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  review_id INT NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rhv_review FOREIGN KEY (review_id) REFERENCES reviews(review_id),
  CONSTRAINT fk_rhv_user   FOREIGN KEY (user_id)   REFERENCES users(id),
  CONSTRAINT uq_review_helpful_vote UNIQUE (review_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
