-- Insert sample data for testing the student entry system

-- Insert Faculty/Schools
INSERT INTO faculty_school_list (faculty_code, faculty_name, short_name, description, established_year, contact_email, contact_phone) VALUES
('ENG', 'Faculty of Engineering', 'FOE', 'Engineering and Technology Programs', 2005, 'engineering@sgtuniversity.org', '+91-9876543210'),
('MGMT', 'Faculty of Management', 'FOM', 'Business and Management Programs', 2008, 'management@sgtuniversity.org', '+91-9876543211'),
('SCI', 'Faculty of Science', 'FOS', 'Pure and Applied Sciences', 2007, 'science@sgtuniversity.org', '+91-9876543212')
ON CONFLICT (faculty_code) DO NOTHING;

-- Get faculty IDs for reference
DO $$
DECLARE
    eng_faculty_id UUID;
    mgmt_faculty_id UUID;
    sci_faculty_id UUID;
BEGIN
    SELECT id INTO eng_faculty_id FROM faculty_school_list WHERE faculty_code = 'ENG';
    SELECT id INTO mgmt_faculty_id FROM faculty_school_list WHERE faculty_code = 'MGMT';
    SELECT id INTO sci_faculty_id FROM faculty_school_list WHERE faculty_code = 'SCI';

    -- Insert Departments
    INSERT INTO department (faculty_id, department_code, department_name, department_type, short_name, description, contact_email, contact_phone) VALUES
    (eng_faculty_id, 'CSE', 'Computer Science and Engineering', 'ADMISSION', 'CSE', 'Computer Science and Software Engineering', 'cse@sgtuniversity.org', '+91-9876543220'),
    (eng_faculty_id, 'ECE', 'Electronics and Communication Engineering', 'ADMISSION', 'ECE', 'Electronics and Communication Systems', 'ece@sgtuniversity.org', '+91-9876543221'),
    (mgmt_faculty_id, 'MBA', 'Master of Business Administration', 'ADMISSION', 'MBA', 'Business Administration and Management', 'mba@sgtuniversity.org', '+91-9876543222'),
    (mgmt_faculty_id, 'BBA', 'Bachelor of Business Administration', 'ADMISSION', 'BBA', 'Undergraduate Business Studies', 'bba@sgtuniversity.org', '+91-9876543223'),
    (sci_faculty_id, 'PHYS', 'Department of Physics', 'ADMISSION', 'PHYS', 'Physics and Applied Sciences', 'physics@sgtuniversity.org', '+91-9876543224'),
    (sci_faculty_id, 'CHEM', 'Department of Chemistry', 'ADMISSION', 'CHEM', 'Chemistry and Chemical Sciences', 'chemistry@sgtuniversity.org', '+91-9876543225'),
    (sci_faculty_id, 'MATH', 'Department of Mathematics', 'ADMISSION', 'MATH', 'Mathematics and Statistics', 'math@sgtuniversity.org', '+91-9876543226')
    ON CONFLICT (department_code) DO NOTHING;
    
    -- Insert Programs
    INSERT INTO program (department_id, program_code, program_name, program_type, short_name, description, duration_years, duration_semesters, total_credits, admission_capacity) VALUES
    -- CSE Programs
    ((SELECT id FROM department WHERE department_code = 'CSE'), 'BTECH_CSE', 'Bachelor of Technology in Computer Science', 'undergraduate', 'B.Tech CSE', 'Four-year undergraduate program in Computer Science', 4, 8, 160, 120),
    ((SELECT id FROM department WHERE department_code = 'CSE'), 'MTECH_CSE', 'Master of Technology in Computer Science', 'postgraduate', 'M.Tech CSE', 'Two-year postgraduate program in Computer Science', 2, 4, 80, 60),
    -- ECE Programs
    ((SELECT id FROM department WHERE department_code = 'ECE'), 'BTECH_ECE', 'Bachelor of Technology in Electronics', 'undergraduate', 'B.Tech ECE', 'Four-year undergraduate program in Electronics', 4, 8, 160, 100),
    ((SELECT id FROM department WHERE department_code = 'ECE'), 'MTECH_ECE', 'Master of Technology in Electronics', 'postgraduate', 'M.Tech ECE', 'Two-year postgraduate program in Electronics', 2, 4, 80, 40),
    -- MBA Programs
    ((SELECT id FROM department WHERE department_code = 'MBA'), 'MBA_GEN', 'Master of Business Administration - General', 'postgraduate', 'MBA General', 'Two-year general MBA program', 2, 4, 80, 80),
    ((SELECT id FROM department WHERE department_code = 'MBA'), 'MBA_FIN', 'Master of Business Administration - Finance', 'postgraduate', 'MBA Finance', 'Two-year MBA with Finance specialization', 2, 4, 80, 60),
    -- BBA Programs
    ((SELECT id FROM department WHERE department_code = 'BBA'), 'BBA_GEN', 'Bachelor of Business Administration', 'undergraduate', 'BBA', 'Three-year undergraduate business program', 3, 6, 120, 100),
    -- Science Programs
    ((SELECT id FROM department WHERE department_code = 'PHYS'), 'BSC_PHYS', 'Bachelor of Science in Physics', 'undergraduate', 'B.Sc Physics', 'Three-year undergraduate physics program', 3, 6, 120, 60),
    ((SELECT id FROM department WHERE department_code = 'CHEM'), 'BSC_CHEM', 'Bachelor of Science in Chemistry', 'undergraduate', 'B.Sc Chemistry', 'Three-year undergraduate chemistry program', 3, 6, 120, 60),
    ((SELECT id FROM department WHERE department_code = 'MATH'), 'BSC_MATH', 'Bachelor of Science in Mathematics', 'undergraduate', 'B.Sc Mathematics', 'Three-year undergraduate mathematics program', 3, 6, 120, 50)
    ON CONFLICT (program_code) DO NOTHING;

    -- Insert Sections for some programs
    INSERT INTO section (program_id, section_code, section_name, academic_year, semester, batch_year, capacity, room_number, timetable_slot) VALUES
    -- B.Tech CSE Sections
    ((SELECT id FROM program WHERE program_code = 'BTECH_CSE'), 'CSE-A-2024', 'CSE Section A', '2024-25', 1, 2024, 60, 'Room-101', 'Morning'),
    ((SELECT id FROM program WHERE program_code = 'BTECH_CSE'), 'CSE-B-2024', 'CSE Section B', '2024-25', 1, 2024, 60, 'Room-102', 'Morning'),
    -- B.Tech ECE Sections
    ((SELECT id FROM program WHERE program_code = 'BTECH_ECE'), 'ECE-A-2024', 'ECE Section A', '2024-25', 1, 2024, 50, 'Room-201', 'Morning'),
    ((SELECT id FROM program WHERE program_code = 'BTECH_ECE'), 'ECE-B-2024', 'ECE Section B', '2024-25', 1, 2024, 50, 'Room-202', 'Afternoon'),
    -- MBA Sections
    ((SELECT id FROM program WHERE program_code = 'MBA_GEN'), 'MBA-A-2024', 'MBA General Section A', '2024-25', 1, 2024, 40, 'Room-301', 'Morning'),
    ((SELECT id FROM program WHERE program_code = 'MBA_FIN'), 'MBA-F-2024', 'MBA Finance Section', '2024-25', 1, 2024, 30, 'Room-302', 'Afternoon'),
    -- BBA Sections
    ((SELECT id FROM program WHERE program_code = 'BBA_GEN'), 'BBA-A-2024', 'BBA Section A', '2024-25', 1, 2024, 50, 'Room-401', 'Morning'),
    ((SELECT id FROM program WHERE program_code = 'BBA_GEN'), 'BBA-B-2024', 'BBA Section B', '2024-25', 1, 2024, 50, 'Room-402', 'Afternoon')
    ON CONFLICT (section_code) DO NOTHING;
    
END $$;

-- Create admission staff user for testing
INSERT INTO user_login (uid, email, password_hash, role, status) VALUES
('STAFF001', 'admission.staff@sgtuniversity.org', '$2b$10$8vJ1QX5fY6wG3O4N2Th.Ze9PqKQQ8gH7lJ9vFmRXjTp4E6nKoGy7.', 'staff', 'active')
ON CONFLICT (uid) DO NOTHING;

-- Create employee details for admission staff
INSERT INTO employee_details (user_login_id, first_name, last_name, display_name, emp_id, department_id, designation, join_date) VALUES
((SELECT id FROM user_login WHERE uid = 'STAFF001'), 'John', 'Smith', 'John Smith', 'EMP001', (SELECT id FROM department WHERE department_code = 'CSE'), 'Admission Officer', '2024-01-15')
ON CONFLICT (user_login_id) DO NOTHING;

-- Give admission staff permissions for student data entry
INSERT INTO user_department_permission (user_id, department_type, permissions) VALUES
((SELECT id FROM user_login WHERE uid = 'STAFF001'), 'ADMISSION', '{"student_data_entry_edit": true, "approve_student_data": false, "view_analytics": true}')
ON CONFLICT (user_id, department_type) DO NOTHING;

-- Create admin user for testing student approval
INSERT INTO user_login (uid, email, password_hash, role, status) VALUES
('ADMIN001', 'admin@sgtuniversity.org', '$2b$10$8vJ1QX5fY6wG3O4N2Th.Ze9PqKQQ8gH7lJ9vFmRXjTp4E6nKoGy7.', 'admin', 'active')
ON CONFLICT (uid) DO NOTHING;

-- Create employee details for admin
INSERT INTO employee_details (user_login_id, first_name, last_name, display_name, emp_id, department_id, designation, join_date) VALUES
((SELECT id FROM user_login WHERE uid = 'ADMIN001'), 'Jane', 'Doe', 'Jane Doe', 'EMP002', (SELECT id FROM department WHERE department_code = 'CSE'), 'Academic Administrator', '2024-01-10')
ON CONFLICT (user_login_id) DO NOTHING;

-- Give admin approval permissions
INSERT INTO user_department_permission (user_id, department_type, permissions) VALUES
((SELECT id FROM user_login WHERE uid = 'ADMIN001'), 'ADMISSION', '{"student_data_entry_edit": true, "approve_student_data": true, "view_analytics": true}')
ON CONFLICT (user_id, department_type) DO NOTHING;