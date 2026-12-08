-- Migrasi v6 ke v7 untuk menyimpan aktivitas yang telah dibaca per akun.
INSERT INTO schema_migrations (version,status) VALUES ('006_activity_reads','applying');

CREATE TABLE activity_reads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    source ENUM('portfolio', 'verification', 'application') NOT NULL,
    event_id INT NOT NULL,
    read_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_activity_read (user_id, source, event_id),
    CONSTRAINT fk_activity_reader FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

UPDATE schema_migrations SET status='applied',completed_at=CURRENT_TIMESTAMP WHERE version='006_activity_reads';
