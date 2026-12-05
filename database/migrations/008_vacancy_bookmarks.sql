INSERT INTO schema_migrations (version,status) VALUES ('008_vacancy_bookmarks','applying');

CREATE TABLE vacancy_bookmarks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    siswa_id INT NOT NULL,
    lowongan_id INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_vacancy_bookmark (siswa_id, lowongan_id),
    INDEX idx_vacancy_bookmark_list (siswa_id, id),
    CONSTRAINT fk_bookmark_student FOREIGN KEY (siswa_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_bookmark_vacancy FOREIGN KEY (lowongan_id) REFERENCES internship_vacancies(id) ON DELETE CASCADE
) ENGINE=InnoDB;

UPDATE schema_migrations SET status='applied',completed_at=CURRENT_TIMESTAMP WHERE version='008_vacancy_bookmarks';
