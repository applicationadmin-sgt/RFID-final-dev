-- Create test data for the RFID management system
-- This script will create sample faculties, departments, programs, and sections

-- Insert sample faculties
INSERT INTO faculty_school_list (id, faculty_code, faculty_name, short_name, description, is_active) VALUES
('f1234567-1234-1234-1234-123456789001', 'ENG', 'School of Engineering', 'Engineering', 'Engineering and Technology programs', true),
('f1234567-1234-1234-1234-123456789002', 'MED', 'School of Medicine', 'Medicine', 'Medical and Health Sciences programs', true),
('f1234567-1234-1234-1234-123456789003', 'BUS', 'School of Business', 'Business', 'Business and Management programs', true),
('f1234567-1234-1234-1234-123456789004', 'SCI', 'School of Sciences', 'Sciences', 'Pure and Applied Sciences programs', true)
ON CONFLICT (faculty_code) DO NOTHING;

-- Insert sample departments for Engineering
INSERT INTO department (id, faculty_id, department_code, department_name, department_type, short_name, description, is_active) VALUES
('d1234567-1234-1234-1234-123456789001', 'f1234567-1234-1234-1234-123456789001', 'CSE', 'Computer Science and Engineering', 'ADMISSION', 'CSE', 'Computer Science and Software Engineering', true),
('d1234567-1234-1234-1234-123456789002', 'f1234567-1234-1234-1234-123456789001', 'ECE', 'Electronics and Communication Engineering', 'ADMISSION', 'ECE', 'Electronics and Communication Systems', true),
('d1234567-1234-1234-1234-123456789003', 'f1234567-1234-1234-1234-123456789001', 'ME', 'Mechanical Engineering', 'ADMISSION', 'ME', 'Mechanical and Production Engineering', true)
ON CONFLICT (department_code) DO NOTHING;

-- Insert sample departments for Business
INSERT INTO department (id, faculty_id, department_code, department_name, department_type, short_name, description, is_active) VALUES
('d1234567-1234-1234-1234-123456789004', 'f1234567-1234-1234-1234-123456789003', 'MBA', 'Master of Business Administration', 'ADMISSION', 'MBA', 'Business Administration and Management', true),
('d1234567-1234-1234-1234-123456789005', 'f1234567-1234-1234-1234-123456789003', 'BBA', 'Bachelor of Business Administration', 'ADMISSION', 'BBA', 'Undergraduate Business Programs', true)
ON CONFLICT (department_code) DO NOTHING;

-- Insert sample departments for Sciences
INSERT INTO department (id, faculty_id, department_code, department_name, department_type, short_name, description, is_active) VALUES
('d1234567-1234-1234-1234-123456789006', 'f1234567-1234-1234-1234-123456789004', 'MATH', 'Mathematics', 'ADMISSION', 'MATH', 'Pure and Applied Mathematics', true),
('d1234567-1234-1234-1234-123456789007', 'f1234567-1234-1234-1234-123456789004', 'PHYS', 'Physics', 'ADMISSION', 'PHYS', 'Physics and Applied Physics', true),
('d1234567-1234-1234-1234-123456789008', 'f1234567-1234-1234-1234-123456789004', 'CHEM', 'Chemistry', 'ADMISSION', 'CHEM', 'Chemistry and Chemical Sciences', true)
ON CONFLICT (department_code) DO NOTHING;

-- Insert sample programs for CSE Department
INSERT INTO program (id, department_id, program_code, program_name, program_type, short_name, description, duration_years, duration_semesters, is_active) VALUES
('p1234567-1234-1234-1234-123456789001', 'd1234567-1234-1234-1234-123456789001', 'BTech-CSE', 'Bachelor of Technology in Computer Science and Engineering', 'undergraduate', 'BTech CSE', 'Undergraduate program in Computer Science', 4, 8, true),
('p1234567-1234-1234-1234-123456789002', 'd1234567-1234-1234-1234-123456789001', 'MTech-CSE', 'Master of Technology in Computer Science and Engineering', 'postgraduate', 'MTech CSE', 'Postgraduate program in Computer Science', 2, 4, true),
('p1234567-1234-1234-1234-123456789003', 'd1234567-1234-1234-1234-123456789001', 'PhD-CSE', 'Doctor of Philosophy in Computer Science and Engineering', 'postgraduate', 'PhD CSE', 'Doctoral program in Computer Science', 4, 8, true)
ON CONFLICT (program_code) DO NOTHING;

-- Insert sample programs for ECE Department
INSERT INTO program (id, department_id, program_code, program_name, program_type, short_name, description, duration_years, duration_semesters, is_active) VALUES
('p1234567-1234-1234-1234-123456789004', 'd1234567-1234-1234-1234-123456789002', 'BTech-ECE', 'Bachelor of Technology in Electronics and Communication Engineering', 'undergraduate', 'BTech ECE', 'Undergraduate program in Electronics', 4, 8, true),
('p1234567-1234-1234-1234-123456789005', 'd1234567-1234-1234-1234-123456789002', 'MTech-ECE', 'Master of Technology in Electronics and Communication Engineering', 'postgraduate', 'MTech ECE', 'Postgraduate program in Electronics', 2, 4, true)
ON CONFLICT (program_code) DO NOTHING;

-- Insert sample programs for ME Department
INSERT INTO program (id, department_id, program_code, program_name, program_type, short_name, description, duration_years, duration_semesters, is_active) VALUES
('p1234567-1234-1234-1234-123456789006', 'd1234567-1234-1234-1234-123456789003', 'BTech-ME', 'Bachelor of Technology in Mechanical Engineering', 'undergraduate', 'BTech ME', 'Undergraduate program in Mechanical Engineering', 4, 8, true),
('p1234567-1234-1234-1234-123456789007', 'd1234567-1234-1234-1234-123456789003', 'MTech-ME', 'Master of Technology in Mechanical Engineering', 'postgraduate', 'MTech ME', 'Postgraduate program in Mechanical Engineering', 2, 4, true)
ON CONFLICT (program_code) DO NOTHING;

-- Insert sample programs for Business Department
INSERT INTO program (id, department_id, program_code, program_name, program_type, short_name, description, duration_years, duration_semesters, is_active) VALUES
('p1234567-1234-1234-1234-123456789008', 'd1234567-1234-1234-1234-123456789004', 'MBA-GEN', 'Master of Business Administration - General', 'postgraduate', 'MBA General', 'General MBA program', 2, 4, true),
('p1234567-1234-1234-1234-123456789009', 'd1234567-1234-1234-1234-123456789004', 'MBA-FIN', 'Master of Business Administration - Finance', 'postgraduate', 'MBA Finance', 'MBA with Finance specialization', 2, 4, true),
('p1234567-1234-1234-1234-123456789010', 'd1234567-1234-1234-1234-123456789005', 'BBA-GEN', 'Bachelor of Business Administration - General', 'undergraduate', 'BBA General', 'General BBA program', 3, 6, true)
ON CONFLICT (program_code) DO NOTHING;

-- Insert sample sections
INSERT INTO section (id, program_id, section_code, section_name, academic_year, semester, batch_year, capacity, current_strength, status) VALUES
('s1234567-1234-1234-1234-123456789001', 'p1234567-1234-1234-1234-123456789001', 'A1', 'BTech CSE Section A1', '2024-25', 1, 2024, 60, 0, 'active'),
('s1234567-1234-1234-1234-123456789002', 'p1234567-1234-1234-1234-123456789001', 'A2', 'BTech CSE Section A2', '2024-25', 1, 2024, 60, 0, 'active'),
('s1234567-1234-1234-1234-123456789003', 'p1234567-1234-1234-1234-123456789004', 'B1', 'BTech ECE Section B1', '2024-25', 1, 2024, 60, 0, 'active'),
('s1234567-1234-1234-1234-123456789004', 'p1234567-1234-1234-1234-123456789006', 'C1', 'BTech ME Section C1', '2024-25', 1, 2024, 60, 0, 'active'),
('s1234567-1234-1234-1234-123456789005', 'p1234567-1234-1234-1234-123456789008', 'M1', 'MBA General Section M1', '2024-25', 1, 2024, 40, 0, 'active'),
('s1234567-1234-1234-1234-123456789006', 'p1234567-1234-1234-1234-123456789010', 'U1', 'BBA General Section U1', '2024-25', 1, 2024, 50, 0, 'active')
ON CONFLICT DO NOTHING;

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;

-- Display summary
SELECT 'Test data created successfully!' as message;
SELECT COUNT(*) as faculty_count FROM faculty_school_list WHERE is_active = true;
SELECT COUNT(*) as department_count FROM department WHERE is_active = true;
SELECT COUNT(*) as program_count FROM program WHERE is_active = true;
SELECT COUNT(*) as section_count FROM section WHERE status = 'active';