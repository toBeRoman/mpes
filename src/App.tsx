import React, { useState } from 'react';
import './App.css';
import internData from './data/mpes_data_r1.json';
import juniorData from './data/mpes_data_r2.json';
import midData from './data/mpes_data_r3.json';
import seniorData from './data/mpes_data_r4.json';
import PerformanceExpectations from './components/PerformanceExpectations';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

type Role = 'Intern' | 'Junior Developer' | 'Mid-level Developer' | 'Senior Developer';

interface AutoTableOptions {
  startY?: number;
  head?: string[][];
  body?: string[][];
  theme?: string;
  styles?: any;
  headStyles?: any;
  bodyStyles?: any;
}

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: AutoTableOptions) => jsPDF;
}

interface Expectation {
  expectation_id: string;
  category_id: string;
  expectation_value: string;
  role_id: string;
  description: string;
  ratings_details: Array<{
    rating_id: number;
    rating_role_description: string;
  }>;
}

type RatingDescriptions = {
  '1': string;
  '2': string;
  '3': string;
  '4': string;
  '5': string;
};

interface RoleData {
  expectations: Expectation[];
  role: string;
}

type View = 'form' | 'evaluation' | 'results' | 'expectations';

function App() {
  const [formData, setFormData] = useState({
    evaluatorName: '',
    evaluatorEmail: '',
    evaluateeName: '',
    evaluateeRole: '' as Role,
    ratings: {} as Record<string, number | 'N/A'>
  });

  const [currentView, setCurrentView] = useState<View>('form');
  const [expectations, setExpectations] = useState<Expectation[]>([]);

  const roleData: Record<Role, RoleData> = {
    'Intern': internData as RoleData,
    'Junior Developer': juniorData as RoleData,
    'Mid-level Developer': midData as RoleData,
    'Senior Developer': seniorData as RoleData
  };

  const resetForm = () => {
    setFormData({
      evaluatorName: '',
      evaluatorEmail: '',
      evaluateeName: '',
      evaluateeRole: '' as Role,
      ratings: {}
    });
    setCurrentView('form');
    setExpectations([]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prevState => ({
      ...prevState,
      [name]: value
    }));
  };

  const handleRatingChange = (expectationId: string, rating: number | 'N/A') => {
    setFormData(prevState => ({
      ...prevState,
      ratings: {
        ...prevState.ratings,
        [expectationId]: rating
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentView === 'form') {
      const selectedRole = formData.evaluateeRole as Role;
      if (selectedRole && roleData[selectedRole]) {
        // Set default ratings of 3 for all expectations
        const defaultRatings = roleData[selectedRole].expectations.reduce((acc, expectation) => ({
          ...acc,
          [expectation.expectation_id]: 3
        }), {});
        
        setFormData(prevState => ({
          ...prevState,
          ratings: defaultRatings
        }));
        
        setCurrentView('evaluation');
        setExpectations(roleData[selectedRole].expectations || []);
      }
    } else if (currentView === 'evaluation') {
      setCurrentView('results');
    } else if (currentView === 'results') {
      resetForm();
    }
  };

  const getRatingDescription = (rating: number, expectation: Expectation): string => {
    const ratingDetail = expectation.ratings_details.find(rd => rd.rating_id === rating);
    return ratingDetail?.rating_role_description || '';
  };

  const calculateResults = () => {
    const applicableRatings = Object.entries(formData.ratings)
      .filter(([_, rating]) => rating !== 'N/A')
      .map(([_, rating]) => rating as number);

    if (applicableRatings.length === 0) return null;

    const average = applicableRatings.reduce((sum, rating) => sum + rating, 0) / applicableRatings.length;
    const totalCriteria = expectations.length;
    const notApplicableCount = Object.values(formData.ratings).filter(rating => rating === 'N/A').length;
    const applicableCount = totalCriteria - notApplicableCount;

    return {
      average,
      totalCriteria,
      notApplicableCount,
      applicableCount
    };
  };

  const getFeedbackAndRecommendations = (average: number) => {
    if (average >= 4.5) {
      return {
        feedback: "Outstanding performance! The evaluatee demonstrates exceptional skills and consistently exceeds expectations.",
        recommendations: [
          "Consider opportunities for leadership roles or mentoring others",
          "Explore advanced technical challenges or specialized projects",
          "Share best practices with the team"
        ]
      };
    } else if (average >= 3.5) {
      return {
        feedback: "Strong performance. The evaluatee meets and often exceeds expectations in most areas.",
        recommendations: [
          "Focus on areas where scores were below 4",
          "Take initiative on more complex projects",
          "Continue developing technical expertise"
        ]
      };
    } else if (average >= 2.5) {
      return {
        feedback: "Satisfactory performance. The evaluatee meets basic expectations but has room for improvement.",
        recommendations: [
          "Create a development plan for areas with lower scores",
          "Seek mentorship from senior team members",
          "Participate in additional training opportunities"
        ]
      };
    } else {
      return {
        feedback: "Performance needs improvement. The evaluatee is not meeting expectations in several areas.",
        recommendations: [
          "Develop a detailed improvement plan with specific goals",
          "Schedule regular check-ins with supervisor",
          "Focus on fundamental skills development"
        ]
      };
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const results = calculateResults();
    const { feedback, recommendations } = getFeedbackAndRecommendations(results?.average || 0);
    
    // Add title
    doc.setFontSize(20);
    doc.text('Performance Evaluation Report', 20, 20);
    
    // Add evaluation details
    doc.setFontSize(12);
    doc.text(`Evaluator: ${formData.evaluatorName}`, 20, 40);
    doc.text(`Evaluatee: ${formData.evaluateeName}`, 20, 50);
    doc.text(`Role: ${formData.evaluateeRole}`, 20, 60);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 70);
    
    // Add overall score
    doc.setFontSize(16);
    doc.text(`Overall Score: ${results?.average.toFixed(1)}/5.0`, 20, 90);
    
    // Add feedback
    doc.setFontSize(14);
    doc.text('Feedback:', 20, 110);
    doc.setFontSize(12);
    doc.text(feedback, 20, 120);
    
    // Add recommendations
    doc.setFontSize(14);
    doc.text('Recommendations:', 20, 140);
    doc.setFontSize(12);
    recommendations.forEach((rec, index) => {
      doc.text(`• ${rec}`, 20, 150 + (index * 10));
    });
    
    // Add detailed results
    doc.setFontSize(14);
    doc.text('Detailed Evaluation:', 20, 200);
    
    const tableData = expectations.map(exp => [
      exp.expectation_value,
      formData.ratings[exp.expectation_id] === 'N/A' ? 'N/A' : formData.ratings[exp.expectation_id].toString()
    ]);
    
    (doc as any).autoTable({
      startY: 210,
      head: [['Criterion', 'Rating']],
      body: tableData,
    });
    
    // Generate filename
    const fileName = `MPES_${formData.evaluateeName.split(' ')[0]}_${formData.evaluateeName.split(' ')[1]}_${new Date().toLocaleDateString().replace(/\//g, '-')}.pdf`;
    
    // Save the PDF
    doc.save(fileName);
  };

  const renderEvaluationForm = () => {
    if (!expectations || expectations.length === 0) {
      return <div>No evaluation criteria available for this role.</div>;
    }

    return (
      <div className="form-section">
        <h2>Evaluation Criteria</h2>
        {expectations.map((expectation) => (
          <div key={expectation.expectation_id} className="criterion-group">
            <h3>{expectation.expectation_value}</h3>
            <div className="expectation-description-wrapper">
              <p className="criterion-description">{expectation.description}</p>
            </div>
            <div className="rating-buttons">
              <button
                type="button"
                className={`rating-button ${formData.ratings[expectation.expectation_id] === 'N/A' ? 'selected' : ''}`}
                onClick={() => handleRatingChange(expectation.expectation_id, 'N/A')}
              >
                N/A
                <span className="rating-description">Not Applicable</span>
              </button>
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  className={`rating-button ${formData.ratings[expectation.expectation_id] === rating ? 'selected' : ''}`}
                  onClick={() => handleRatingChange(expectation.expectation_id, rating)}
                >
                  {rating}
                  <span className="rating-description">{getRatingDescription(rating, expectation)}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderResults = () => {
    const results = calculateResults();
    if (!results) return <div>No ratings provided.</div>;

    const { feedback, recommendations } = getFeedbackAndRecommendations(results.average);

    return (
      <div className="results-section">
        <h2>Evaluation Summary</h2>
        
        <div className="results-overview">
          <div className="overview-card main-score">
            <h3>Overall Score</h3>
            <div className="score-display">
              <span className="score-value">{results.average.toFixed(1)}</span>
              <span className="score-max">/ 5.0</span>
            </div>
            <p className="score-description">
              Based on {results.applicableCount} applicable criteria
            </p>
          </div>

          <div className="overview-stats">
            <div className="stat-card">
              <h4>Total Criteria</h4>
              <p>{results.totalCriteria}</p>
            </div>
            <div className="stat-card">
              <h4>Not Applicable</h4>
              <p>{results.notApplicableCount}</p>
            </div>
            <div className="stat-card">
              <h4>Applicable</h4>
              <p>{results.applicableCount}</p>
            </div>
          </div>
        </div>

        <div className="feedback-section">
          <h3>Feedback</h3>
          <p className="feedback-text">{feedback}</p>
          
          <h3>Recommendations</h3>
          <ul className="recommendations-list">
            {recommendations.map((rec, index) => (
              <li key={index}>{rec}</li>
            ))}
          </ul>
        </div>

        <div className="detailed-results">
          <h3>Detailed Evaluation</h3>
          <div className="results-table">
            <div className="table-header">
              <div className="header-criterion">Criterion</div>
              <div className="header-rating">Rating</div>
            </div>
            {expectations.map((expectation) => (
              <div key={expectation.expectation_id} className="result-row">
                <div className="result-criterion">
                  <h4>{expectation.expectation_value}</h4>
                  <div className="expectation-description-wrapper">
                    <p className="criterion-description">{expectation.description}</p>
                  </div>
                </div>
                <div className="result-rating">
                  {formData.ratings[expectation.expectation_id] === 'N/A' ? (
                    <span className="na-rating">Not Applicable</span>
                  ) : (
                    <div className="rating-display">
                      <span className="rating-value">
                        {formData.ratings[expectation.expectation_id]}
                      </span>
                      <span className="rating-max">/ 5</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="evaluation-info">
          <h3>Evaluation Details</h3>
          <div className="info-grid">
            <div className="info-item">
              <label>Evaluator:</label>
              <span>{formData.evaluatorName}</span>
            </div>
            <div className="info-item">
              <label>Evaluatee:</label>
              <span>{formData.evaluateeName}</span>
            </div>
            <div className="info-item">
              <label>Role:</label>
              <span>{formData.evaluateeRole}</span>
            </div>
            <div className="info-item">
              <label>Date:</label>
              <span>{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <button 
          className="download-button"
          onClick={generatePDF}
        >
          Download as PDF
        </button>
      </div>
    );
  };

  const renderNavigationButton = () => {
    if (currentView === 'expectations') {
      return (
        <button 
          className="nav-button"
          onClick={() => setCurrentView('form')}
        >
          Back to Evaluation
        </button>
      );
    }
    return (
      <button 
        className="nav-button"
        onClick={() => setCurrentView('expectations')}
      >
        View Expectations
      </button>
    );
  };

  if (currentView === 'expectations') {
    return (
      <div className="App">
        <PerformanceExpectations />
        {renderNavigationButton()}
      </div>
    );
  }

  return (
    <div className="App">
      <div className="welcome-container">
        <h1>Welcome to Performance Evaluation System</h1>
        <form onSubmit={handleSubmit} className="evaluation-form">
          {currentView === 'form' && (
            <>
              <div className="form-section">
                <h2>Evaluator Information</h2>
                <div className="form-group">
                  <label htmlFor="evaluatorName">Evaluator Full Name:</label>
                  <input
                    type="text"
                    id="evaluatorName"
                    name="evaluatorName"
                    value={formData.evaluatorName}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="evaluatorEmail">Evaluator Email:</label>
                  <input
                    type="email"
                    id="evaluatorEmail"
                    name="evaluatorEmail"
                    value={formData.evaluatorEmail}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-section">
                <h2>Evaluatee Information</h2>
                <div className="form-group">
                  <label htmlFor="evaluateeName">Evaluatee Full Name:</label>
                  <input
                    type="text"
                    id="evaluateeName"
                    name="evaluateeName"
                    value={formData.evaluateeName}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="evaluateeRole">Evaluatee Role:</label>
                  <select
                    id="evaluateeRole"
                    name="evaluateeRole"
                    value={formData.evaluateeRole}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select a role</option>
                    <option value="Intern">Intern</option>
                    <option value="Junior Developer">Junior Developer</option>
                    <option value="Mid-level Developer">Mid-level Developer</option>
                    <option value="Senior Developer">Senior Developer</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {currentView === 'evaluation' && renderEvaluationForm()}
          {currentView === 'results' && renderResults()}

          <button type="submit" className="submit-button">
            {currentView === 'form' ? 'Start Evaluation' : 
             currentView === 'evaluation' ? 'Submit Evaluation' : 'Start New Evaluation'}
          </button>
        </form>
      </div>
      {renderNavigationButton()}
    </div>
  );
}

export default App;
