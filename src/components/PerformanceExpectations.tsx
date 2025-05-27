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
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    const tableWidth = pageWidth - (margin * 2);
    const firstColWidth = tableWidth * 0.3;
    const otherColWidth = (tableWidth * 0.7) / Object.keys(roleData).length;

    // Add title
    doc.setFontSize(24);
    doc.setTextColor(44, 62, 80); // Dark blue color
    doc.text('Performance Expectations by Role', pageWidth / 2, margin, { align: 'center' });

    // Add subtitle with date
    doc.setFontSize(12);
    doc.setTextColor(108, 117, 125); // Gray color
    doc.text(`Generated on ${new Date().toLocaleDateString()}`, pageWidth / 2, margin + 25, { align: 'center' });

    // Table headers
    const head = [
      [
        'Category',
        ...Object.keys(roleData)
      ]
    ];

    // Rating colors (very pale, barely visible pastels)
    const ratingColors: Record<number, [number, number, number]> = {
      1: [255, 240, 240],   // Very Light Red
      2: [255, 247, 235],   // Very Light Orange
      3: [255, 255, 240],   // Very Light Yellow
      4: [240, 255, 240],   // Very Light Green
      5: [240, 248, 255]    // Very Light Blue
    };

    // Table body
    const body: any[] = [];
    allCategories.forEach(categoryId => {
      // First row: category name and descriptions for each role
      const descRow = [
        roleData['Intern'].expectations.find(exp => exp.category_id === categoryId)?.expectation_value || 'N/A',
        ...Object.entries(roleData).map(([role, data]) => {
          const expectation = data.expectations.find(exp => exp.category_id === categoryId);
          return expectation ? expectation.description : 'Not Applicable';
        })
      ];
      body.push(descRow);

      // Next 5 rows: ratings 1-5 for each role, color-coded
      for (let ratingNum = 1; ratingNum <= 5; ratingNum++) {
        const ratingRow = [
          ratingNum === 1 ? 'Ratings:' : '', // Only show label on first rating row
          ...Object.entries(roleData).map(([role, data]) => {
            const expectation = data.expectations.find(exp => exp.category_id === categoryId);
            if (!expectation) return '';
            const rating = expectation.ratings_details.find(r => r.rating_id === ratingNum);
            return rating ? `[${rating.rating_id}] ${rating.rating_role_description}` : '';
          })
        ];
        body.push(ratingRow);
      }
    });

    // For color backgrounds, store which rows are rating rows and their rating number
    const ratingRowInfo: { rowIdx: number; ratingNum: number }[] = [];
    let rowIdx = 0;
    allCategories.forEach(() => {
      rowIdx++; // skip desc row
      for (let ratingNum = 1; ratingNum <= 5; ratingNum++) {
        ratingRowInfo.push({ rowIdx, ratingNum });
        rowIdx++;
      }
    });

    let currentPage = 1;
    const addPageNumber = () => {
      doc.setFontSize(10);
      doc.setTextColor(108, 117, 125);
      doc.text(`Page ${currentPage}`, pageWidth - margin, pageHeight - margin);
      currentPage++;
    };

    (doc as any).autoTable({
      head,
      body,
      startY: margin + 50,
      styles: { 
        fontSize: 10,
        cellPadding: 8,
        lineColor: [200, 200, 200],
        lineWidth: 0.5,
        font: 'helvetica',
        overflow: 'linebreak',
        cellWidth: 'wrap',
        minCellHeight: 20
      },
      headStyles: { 
        fillColor: [41, 128, 185],
        fontSize: 12,
        fontStyle: 'bold',
        textColor: [255, 255, 255],
        halign: 'center'
      },
      columnStyles: {
        0: { 
          cellWidth: firstColWidth,
          fontStyle: 'bold',
          fillColor: [248, 249, 250]
        },
        1: { cellWidth: otherColWidth },
        2: { cellWidth: otherColWidth },
        3: { cellWidth: otherColWidth },
        4: { cellWidth: otherColWidth }
      },
      tableWidth: tableWidth,
      margin: { left: margin, right: margin },
      didDrawPage: addPageNumber,
      alternateRowStyles: {
        fillColor: [255, 255, 255]
      },
      theme: 'grid',
      willDrawCell: function(data: any) {
        // Color only rating rows (not description rows)
        const info = ratingRowInfo.find(r => r.rowIdx === data.row.index);
        if (info && data.column.index > 0) {
          const color = ratingColors[info.ratingNum];
          if (color) {
            doc.setFillColor(color[0], color[1], color[2]); // full opacity
            doc.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, 'F');
          }
        }
      }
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