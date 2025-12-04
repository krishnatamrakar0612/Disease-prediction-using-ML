// Check authentication
const token = localStorage.getItem('token');
if (!token) {
    window.location.href = '/login';
}

document.addEventListener('DOMContentLoaded', () => {
    // Logout functionality
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            window.location.href = '/login';
        });
    }

    const symptomSearch = document.getElementById('symptom-search');
    const symptomList = document.getElementById('symptom-list');
    const selectedSymptomsContainer = document.getElementById('selected-symptoms');
    const predictBtn = document.getElementById('predict-btn');
    const resultsSection = document.getElementById('results-section');

    let allSymptoms = [];
    let selectedSymptoms = new Set();

    // Fetch symptoms from API
    fetch('/api/symptoms', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
        .then(response => {
            if (response.status === 401) {
                localStorage.removeItem('token');
                window.location.href = '/login';
                return;
            }
            return response.json();
        })
        .then(data => {
            if (data && data.symptoms) {
                allSymptoms = data.symptoms;
            }
        })
        .catch(err => console.error('Error fetching symptoms:', err));

    // Filter symptoms on input
    symptomSearch.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        if (query.length < 1) {
            symptomList.classList.add('hidden');
            return;
        }

        const filtered = allSymptoms.filter(s => s.replace(/_/g, ' ').includes(query));
        renderDropdown(filtered);
    });

    // Hide dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!symptomSearch.contains(e.target) && !symptomList.contains(e.target)) {
            symptomList.classList.add('hidden');
        }
    });

    function renderDropdown(symptoms) {
        symptomList.innerHTML = '';
        if (symptoms.length === 0) {
            symptomList.classList.add('hidden');
            return;
        }

        symptoms.forEach(symptom => {
            if (selectedSymptoms.has(symptom)) return;

            const div = document.createElement('div');
            div.className = 'dropdown-item';
            div.textContent = symptom.replace(/_/g, ' '); // Format for display
            div.addEventListener('click', () => {
                addSymptom(symptom);
                symptomSearch.value = '';
                symptomList.classList.add('hidden');
            });
            symptomList.appendChild(div);
        });

        symptomList.classList.remove('hidden');
    }

    function addSymptom(symptom) {
        selectedSymptoms.add(symptom);
        renderSelectedSymptoms();
        updatePredictButton();
    }

    function removeSymptom(symptom) {
        selectedSymptoms.delete(symptom);
        renderSelectedSymptoms();
        updatePredictButton();
    }

    function renderSelectedSymptoms() {
        selectedSymptomsContainer.innerHTML = '';
        if (selectedSymptoms.size === 0) {
            selectedSymptomsContainer.innerHTML = '<span class="placeholder-text">No symptoms selected yet.</span>';
            return;
        }

        selectedSymptoms.forEach(symptom => {
            const tag = document.createElement('div');
            tag.className = 'tag';
            tag.innerHTML = `
                ${symptom.replace(/_/g, ' ')}
                <span class="tag-remove">&times;</span>
            `;
            tag.querySelector('.tag-remove').addEventListener('click', () => removeSymptom(symptom));
            selectedSymptomsContainer.appendChild(tag);
        });
    }

    function updatePredictButton() {
        predictBtn.disabled = selectedSymptoms.size === 0;
    }

    predictBtn.addEventListener('click', () => {
        if (selectedSymptoms.size === 0) return;

        // Show loading state
        resultsSection.classList.remove('hidden');
        document.getElementById('result-dt').textContent = 'Analyzing...';
        document.getElementById('result-rf').textContent = 'Analyzing...';
        document.getElementById('result-nb').textContent = 'Analyzing...';

        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });

        fetch('/api/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ symptoms: Array.from(selectedSymptoms) }),
        })
            .then(response => {
                if (response.status === 401) {
                    localStorage.removeItem('token');
                    window.location.href = '/login';
                    return;
                }
                return response.json();
            })
            .then(data => {
                if (data) {
                    document.getElementById('result-dt').textContent = data.DecisionTree;
                    document.getElementById('result-rf').textContent = data.RandomForest;
                    document.getElementById('result-nb').textContent = data.NaiveBayes;
                }
            })
            .catch(err => {
                console.error('Error predicting:', err);
                alert('An error occurred while predicting. Please try again.');
            });
    });
});
