// Student dashboard functions

// Load student's courses based on program and year
async function loadStudentCourses() {
    const programId = sessionStorage.getItem('studentProgram');
    const year = sessionStorage.getItem('studentYear');
    
    if (!programId || !year) {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        // Query by program only, then filter/sort client-side for compatibility.
        const coursesSnapshot = await db.collection('courses')
            .where('programId', '==', programId)
            .get();
        
        const courses = [];
        coursesSnapshot.forEach(doc => {
            const course = doc.data();
            if (String(course.yearLevel) !== String(year)) {
                return;
            }
            courses.push({
                id: doc.id,
                ...course
            });
        });
        courses.sort((a, b) => (a.courseCode || '').localeCompare(b.courseCode || ''));
        
        // Display courses
        displayCourses(courses);
        
        // Get documents for each course
        await loadDocumentsForCourses(courses);
        
    } catch (error) {
        console.error('Error loading courses:', error);
        showError('Failed to load your courses');
    }
}

// Display courses in dashboard
function displayCourses(courses) {
    const container = document.getElementById('coursesContainer');
    if (!container) return;
    
    const semester1 = courses.filter(c => c.semester === 1);
    const semester2 = courses.filter(c => c.semester === 2);
    const ungrouped = courses.filter(c => c.semester !== 1 && c.semester !== 2);
    
    let html = '';
    
    if (semester1.length > 0) {
        html += '<h3 class="text-lg font-semibold mb-4">Semester 1</h3>';
        html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">';
        semester1.forEach(course => {
            html += createCourseCard(course);
        });
        html += '</div>';
    }
    
    if (semester2.length > 0) {
        html += '<h3 class="text-lg font-semibold mb-4">Semester 2</h3>';
        html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
        semester2.forEach(course => {
            html += createCourseCard(course);
        });
        html += '</div>';
    }

    if (ungrouped.length > 0) {
        html += '<h3 class="text-lg font-semibold mb-4">Courses</h3>';
        html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
        ungrouped.forEach(course => {
            html += createCourseCard(course);
        });
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Create course card HTML
function createCourseCard(course) {
    const params = new URLSearchParams({
        id: course.id || '',
        code: course.courseCode || '',
        name: course.courseName || '',
        year: String(course.yearLevel || sessionStorage.getItem('studentYear') || ''),
        semester: String(course.semester || ''),
        lecturer: course.lecturer || '',
        program: sessionStorage.getItem('studentProgramName') || ''
    });
    const banner = generateCourseBanner(course);

    return `
        <div class="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
            <img src="${banner}" alt="${course.courseName || course.courseCode} cover"
                 class="w-full h-28 object-cover rounded-lg mb-4 border border-gray-100" loading="lazy">
            <div class="flex justify-between items-start mb-4">
                <h4 class="font-bold text-lg">${course.courseCode}</h4>
                <span class="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">${course.credits || '-'} credits</span>
            </div>
            <p class="text-gray-700 mb-4">${course.courseName}</p>
            ${course.lecturer ? `<p class="text-sm text-gray-500 mb-4">Lecturer: ${course.lecturer}</p>` : ''}
            <div class="flex justify-between items-center">
                <span class="text-sm text-gray-500" id="docCount-${course.id}">Loading documents...</span>
                <a href="course.html?${params.toString()}" class="bg-blue-900 text-white px-4 py-2 rounded hover:bg-blue-800 transition text-sm">
                    View Materials
                </a>
            </div>
        </div>
    `;
}

function generateCourseBanner(course) {
    const code = (course.courseCode || 'COURSE').toUpperCase();
    const name = (course.courseName || 'Course').toLowerCase();
    const theme = pickCourseTheme(name);
    const safeTitle = escapeForSvg((course.courseName || code).slice(0, 32));
    const safeCode = escapeForSvg(code.slice(0, 10));

    const svg = `
        <svg xmlns='http://www.w3.org/2000/svg' width='800' height='260' viewBox='0 0 800 260'>
            <defs>
                <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
                    <stop offset='0%' stop-color='${theme.from}'/>
                    <stop offset='100%' stop-color='${theme.to}'/>
                </linearGradient>
            </defs>
            <rect width='800' height='260' fill='url(#g)'/>
            <circle cx='705' cy='-25' r='160' fill='rgba(255,255,255,0.14)'/>
            <circle cx='95' cy='290' r='140' fill='rgba(255,255,255,0.1)'/>
            <text x='44' y='132' fill='white' font-size='46' font-family='Arial, sans-serif' font-weight='700'>${safeCode}</text>
            <text x='44' y='178' fill='rgba(255,255,255,0.92)' font-size='28' font-family='Arial, sans-serif'>${safeTitle}</text>
        </svg>
    `;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function pickCourseTheme(name) {
    const themes = [
        { from: '#0f766e', to: '#14b8a6' },
        { from: '#1d4ed8', to: '#3b82f6' },
        { from: '#7c2d12', to: '#f97316' },
        { from: '#4c1d95', to: '#8b5cf6' },
        { from: '#1f2937', to: '#4b5563' }
    ];

    if (name.includes('math') || name.includes('calculus') || name.includes('algebra')) return themes[0];
    if (name.includes('computer') || name.includes('software') || name.includes('program')) return themes[1];
    if (name.includes('electrical') || name.includes('electronics') || name.includes('physics')) return themes[2];
    if (name.includes('business') || name.includes('economics') || name.includes('account')) return themes[3];
    return themes[4];
}

function escapeForSvg(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Load document counts for courses
async function loadDocumentsForCourses(courses) {
    const tasks = courses.map(async (course) => {
        try {
            const snapshot = await db.collection('documents')
                .where('courseId', '==', course.id)
                .where('isActive', '==', true)
                .get();
            
            const count = snapshot.size;
            const countElement = document.getElementById(`docCount-${course.id}`);
            if (countElement) {
                countElement.textContent = `${count} document${count !== 1 ? 's' : ''}`;
            }
        } catch (error) {
            console.error('Error loading document count:', error);
        }
    });

    await Promise.all(tasks);
}

// Load single course details
async function loadCourseDetails(courseId) {
    try {
        const courseDoc = await db.collection('courses').doc(courseId).get();
        
        if (!courseDoc.exists) {
            showError('Course not found');
            return;
        }
        
        const course = {
            id: courseDoc.id,
            ...courseDoc.data()
        };
        
        displayCourseHeader(course);
        
        // Load documents for this course
        await loadCourseDocuments(courseId);
        
    } catch (error) {
        console.error('Error loading course:', error);
        showError('Failed to load course details');
    }
}

// Display course header
function displayCourseHeader(course) {
    const header = document.getElementById('courseHeader');
    if (!header) return;
    
    header.innerHTML = `
        <h1 class="text-2xl font-bold text-gray-900">${course.courseCode} - ${course.courseName}</h1>
        <p class="text-gray-600">${course.lecturer ? `Lecturer: ${course.lecturer}` : ''}</p>
    `;
}

// Load documents for a course
async function loadCourseDocuments(courseId) {
    try {
        const snapshot = await db.collection('documents')
            .where('courseId', '==', courseId)
            .where('isActive', '==', true)
            .orderBy('createdAt', 'desc')
            .get();
        
        const documents = [];
        snapshot.forEach(doc => {
            documents.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        displayDocuments(documents);
        
    } catch (error) {
        console.error('Error loading documents:', error);
        showError('Failed to load documents');
    }
}

// Display documents grouped by type
function displayDocuments(documents) {
    const container = document.getElementById('documentsContainer');
    if (!container) return;
    
    if (documents.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8">No documents available for this course yet.</p>';
        return;
    }
    
    const groups = {
        lecture: documents.filter(d => d.documentType === 'lecture'),
        past_paper: documents.filter(d => d.documentType === 'past_paper'),
        assignment: documents.filter(d => d.documentType === 'assignment'),
        presentation: documents.filter(d => d.documentType === 'presentation'),
        other: documents.filter(d => d.documentType === 'other')
    };
    
    let html = '';
    
    if (groups.lecture.length > 0) {
        html += '<h3 class="text-lg font-semibold mb-4">Lecture Notes</h3>';
        html += '<div class="space-y-3 mb-8">';
        groups.lecture.forEach(doc => {
            html += createDocumentRow(doc);
        });
        html += '</div>';
    }
    
    if (groups.past_paper.length > 0) {
        html += '<h3 class="text-lg font-semibold mb-4">Past Papers</h3>';
        html += '<div class="space-y-3 mb-8">';
        groups.past_paper.forEach(doc => {
            html += createDocumentRow(doc);
        });
        html += '</div>';
    }
    
    if (groups.assignment.length > 0) {
        html += '<h3 class="text-lg font-semibold mb-4">Assignments</h3>';
        html += '<div class="space-y-3 mb-8">';
        groups.assignment.forEach(doc => {
            html += createDocumentRow(doc);
        });
        html += '</div>';
    }
    
    if (groups.presentation.length > 0) {
        html += '<h3 class="text-lg font-semibold mb-4">Presentations</h3>';
        html += '<div class="space-y-3 mb-8">';
        groups.presentation.forEach(doc => {
            html += createDocumentRow(doc);
        });
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// Create document row HTML
function createDocumentRow(doc) {
    const icon = getFileIcon(doc.fileType);
    const date = new Date(doc.createdAt?.toDate()).toLocaleDateString();
    
    return `
        <div class="bg-white rounded-lg shadow p-4 flex justify-between items-center">
            <div class="flex items-center">
                <span class="text-2xl mr-3">${icon}</span>
                <div>
                    <h4 class="font-medium">${doc.title}</h4>
                    <p class="text-sm text-gray-500">Added: ${date} • ${formatFileSize(doc.fileSize)}</p>
                </div>
            </div>
            <button onclick="viewDocument('${doc.id}')" class="bg-blue-900 text-white px-4 py-2 rounded hover:bg-blue-800 transition">
                <i class="fas fa-eye mr-2"></i>View
            </button>
        </div>
    `;
}

// View document (secure, non-downloadable)
function viewDocument(docId) {
    // Open in new window with viewer
    window.open(`viewer.html?id=${docId}`, '_blank');
}

// Helper functions
function getFileIcon(fileType) {
    const icons = {
        'pdf': '📄',
        'docx': '📝',
        'doc': '📝',
        'pptx': '📊',
        'ppt': '📊'
    };
    return icons[fileType] || '📁';
}

function formatFileSize(bytes) {
    if (bytes >= 1073741824) {
        return (bytes / 1073741824).toFixed(2) + ' GB';
    } else if (bytes >= 1048576) {
        return (bytes / 1048576).toFixed(2) + ' MB';
    } else if (bytes >= 1024) {
        return (bytes / 1024).toFixed(2) + ' KB';
    }
    return bytes + ' bytes';
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.remove('hidden');
        setTimeout(() => errorDiv.classList.add('hidden'), 5000);
    }
}
