-- Simple insert script without complex DO blocks

-- Insert Departments
INSERT INTO department (faculty_id, department_code, department_name, department_type, short_name, description, contact_email, contact_phone) VALUES
((SELECT id FROM faculty_school_list WHERE faculty_code = 'ENG'), 'CSE', 'Computer Science and Engineering', 'ADMISSION', 'CSE', 'Computer Science and Software Engineering', 'cse@sgtuniversity.org', '+91-9876543220'),
((SELECT id FROM faculty_school_list WHERE faculty_code = 'ENG'), 'ECE', 'Electronics and Communication Engineering', 'ADMISSION', 'ECE', 'Electronics and Communication Systems', 'ece@sgtuniversity.org', '+91-9876543221'),
((SELECT id FROM faculty_school_list WHERE faculty_code = 'MGMT'), 'MBA', 'Master of Business Administration', 'ADMISSION', 'MBA', 'Business Administration and Management', 'mba@sgtuniversity.org', '+91-9876543222'),
((SELECT id FROM faculty_school_list WHERE faculty_code = 'MGMT'), 'BBA', 'Bachelor of Business Administration', 'ADMISSION', 'BBA', 'Undergraduate Business Studies', 'bba@sgtuniversity.org', '+91-9876543223'),
((SELECT id FROM faculty_school_list WHERE faculty_code = 'SCI'), 'PHYS', 'Department of Physics', 'ADMISSION', 'PHYS', 'Physics and Applied Sciences', 'physics@sgtuniversity.org', '+91-9876543224')
ON CONFLICT (department_code) DO NOTHING;

-- Insert Programs
INSERT INTO program (department_id, program_code, program_name, program_type, short_name, description, duration_years, duration_semesters, total_credits, admission_capacity) VALUES
((SELECT id FROM department WHERE department_code = 'CSE'), 'BTECH_CSE', 'Bachelor of Technology in Computer Science', 'undergraduate', 'B.Tech CSE', 'Four-year undergraduate program in Computer Science', 4, 8, 160, 120),
((SELECT id FROM department WHERE department_code = 'CSE'), 'MTECH_CSE', 'Master of Technology in Computer Science', 'postgraduate', 'M.Tech CSE', 'Two-year postgraduate program in Computer Science', 2, 4, 80, 60),
((SELECT id FROM department WHERE department_code = 'ECE'), 'BTECH_ECE', 'Bachelor of Technology in Electronics', 'undergraduate', 'B.Tech ECE', 'Four-year undergraduate program in Electronics', 4, 8, 160, 100),
((SELECT id FROM department WHERE department_code = 'MBA'), 'MBA_GEN', 'Master of Business Administration - General', 'postgraduate', 'MBA General', 'Two-year general MBA program', 2, 4, 80, 80),
((SELECT id FROM department WHERE department_code = 'BBA'), 'BBA_GEN', 'Bachelor of Business Administration', 'undergraduate', 'BBA', 'Three-year undergraduate business program', 3, 6, 120, 100),
((SELECT id FROM department WHERE department_code = 'PHYS'), 'BSC_PHYS', 'Bachelor of Science in Physics', 'undergraduate', 'B.Sc Physics', 'Three-year undergraduate physics program', 3, 6, 120, 60)
ON CONFLICT (program_code) DO NOTHING;

-- Insert Sections
INSERT INTO section (program_id, section_code, section_name, academic_year, semester, batch_year, capacity, room_number, timetable_slot) VALUES
((SELECT id FROM program WHERE program_code = 'BTECH_CSE'), 'CSE-A-2024', 'CSE Section A', '2024-25', 1, 2024, 60, 'Room-101', 'Morning'),
((SELECT id FROM program WHERE program_code = 'BTECH_CSE'), 'CSE-B-2024', 'CSE Section B', '2024-25', 1, 2024, 60, 'Room-102', 'Morning'),
((SELECT id FROM program WHERE program_code = 'BTECH_ECE'), 'ECE-A-2024', 'ECE Section A', '2024-25', 1, 2024, 50, 'Room-201', 'Morning'),
((SELECT id FROM program WHERE program_code = 'MBA_GEN'), 'MBA-A-2024', 'MBA General Section A', '2024-25', 1, 2024, 40, 'Room-301', 'Morning'),
((SELECT id FROM program WHERE program_code = 'BBA_GEN'), 'BBA-A-2024', 'BBA Section A', '2024-25', 1, 2024, 50, 'Room-401', 'Morning')
ON CONFLICT (section_code) DO NOTHING;

-- Create admission staff user for testing
INSERT INTO user_login (uid, email, password_hash, role, status) VALUES
('STAFF001', 'admission.staff@sgtuniversity.org', '$2b$10$8vJ1QX5fY6wG3O4N2Th.Ze9PqKQQ8gH7lJ9vFmRXjTp4E6nKoGy7.', 'staff', 'active')
ON CONFLICT (uid) DO NOTHING;

-- Create admin user for testing student approval
INSERT INTO user_login (uid, email, password_hash, role, status) VALUES
('ADMIN001', 'admin@sgtuniversity.org', '$2b$10$8vJ1QX5fY6wG3O4N2Th.Ze9PqKQQ8gH7lJ9vFmRXjTp4E6nKoGy7.', 'admin', 'active')
ON CONFLICT (uid) DO NOTHING;