-- Migrasi v5 ke v6 untuk foto profil siswa.
INSERT INTO schema_migrations(version,status) VALUES('005_student_profile','applying');
ALTER TABLE students ADD photo_revision CHAR(36) NULL;
CREATE TABLE student_profile_photos (
    id INT PRIMARY KEY,
    photo_data MEDIUMBLOB NOT NULL,
    CONSTRAINT fk_profile_photo_student FOREIGN KEY (id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;
UPDATE schema_migrations SET status='applied',completed_at=CURRENT_TIMESTAMP WHERE version='005_student_profile';
