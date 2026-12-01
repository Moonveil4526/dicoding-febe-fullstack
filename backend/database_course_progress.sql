-- Tabel untuk tracking progress user per course
USE learning_app;

CREATE TABLE IF NOT EXISTS course_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    course_id INT NOT NULL,
    modules_read JSON DEFAULT (JSON_ARRAY()),
    total_modules INT DEFAULT 0,
    progress_percent DECIMAL(5,2) DEFAULT 0.00,
    last_module_read INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_course (user_id, course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Index untuk performa
CREATE INDEX idx_user_course_progress ON course_progress(user_id, course_id);
CREATE INDEX idx_course_id ON course_progress(course_id);

-- modules_read format: [1, 2, 3, 4] = array of module numbers that user has read
-- progress_percent: calculated as (modules_read.length / total_modules) * 100
