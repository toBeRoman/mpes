import React from 'react';
import internData from '../data/mpes_data_r1.json';
import juniorData from '../data/mpes_data_r2.json';
import midData from '../data/mpes_data_r3.json';
import seniorData from '../data/mpes_data_r4.json';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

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

interface RoleData {
  expectations: Expectation[];
  role: string;
}

const PerformanceExpectations: React.FC = () => {
  const roleData: Record<string, RoleData> = {
    'Intern': internData as RoleData,
    'Junior Developer': juniorData as RoleData,
    'Mid-level Developer': midData as RoleData,
    'Senior Developer': seniorData as RoleData
  };

  // Get all unique category IDs across all roles
  const allCategories = Array.from(new Set(
    Object.values(roleData).flatMap(data => 
      data.expectations.map(exp => exp.category_id)
    )
  ));

  // PDF download handler
  const handleDownloadPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a3' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const tableWidth = pageWidth - 80; // 40pt margin on each side
    const firstColWidth = tableWidth * 0.5;
    const otherColWidth = (tableWidth * 0.5) / Object.keys(roleData).length;

    // Table headers
    const head = [
      [
        'Category',
        ...Object.keys(roleData)
      ]
    ];

    // Table body
    const body = allCategories.map(categoryId => {
      const categoryExpectations = Object.entries(roleData).map(([role, data]) => {
        const expectation = data.expectations.find(exp => exp.category_id === categoryId);
        if (!expectation) return 'Not Applicable';
        // Combine description and ratings
        const ratings = expectation.ratings_details.map(
          r => `${r.rating_id}: ${r.rating_role_description}`
        ).join('\n');
        return `${expectation.description}\n${ratings}`;
      });
      // Category name in first column
      const categoryName = roleData['Intern'].expectations.find(exp => exp.category_id === categoryId)?.expectation_value;
      return [
        categoryName || 'N/A',
        ...categoryExpectations
      ];
    });

    (doc as any).autoTable({
      head,
      body,
      startY: 60,
      styles: { fontSize: 12, cellPadding: 6, cellWidth: 'wrap' },
      headStyles: { fillColor: [41, 128, 185], fontSize: 14 },
      columnStyles: {
        0: { cellWidth: firstColWidth },
        1: { cellWidth: otherColWidth },
        2: { cellWidth: otherColWidth },
        3: { cellWidth: otherColWidth },
        4: { cellWidth: otherColWidth },
      },
      tableWidth: tableWidth
    });

    doc.save('Performance_Expectations.pdf');
  };

  return (
    <div className="expectations-page">
      <h1>Performance Expectations by Role</h1>
      <div className="expectations-table-container">
        <table className="expectations-table">
          <thead>
            <tr>
              <th>Category</th>
              {Object.keys(roleData).map(role => (
                <th key={role}>{role}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allCategories.map(categoryId => {
              const categoryExpectations = Object.entries(roleData).map(([role, data]) => {
                const expectation = data.expectations.find(exp => exp.category_id === categoryId);
                return { role, expectation };
              });

              return (
                <tr key={categoryId}>
                  <td className="category-cell">
                    {categoryExpectations[0].expectation?.expectation_value || 'N/A'}
                  </td>
                  {categoryExpectations.map(({ role, expectation }) => (
                    <td key={role} className="expectation-cell">
                      {expectation ? (
                        <div className="expectation-content">
                          <div className="expectation-description-wrapper">
                            <p className="expectation-description">{expectation.description}</p>
                          </div>
                          <div className="rating-levels">
                            {expectation.ratings_details.map(rating => (
                              <div key={rating.rating_id} className="rating-level">
                                <span className="rating-number">{rating.rating_id}</span>
                                <span className="rating-description">{rating.rating_role_description}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <span className="not-applicable">Not Applicable</span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button className="download-button" style={{margin: '2rem auto 0', display: 'block'}} onClick={handleDownloadPDF}>
        Download as PDF
      </button>
    </div>
  );
};

export default PerformanceExpectations; 