
'use client';

export default function PayrollHistory() {
  const payrollData = [
    {
      month: 'December 2023',
      date: 'Dec 30, 2023',
      grossPay: 4500,
      deductions: 890,
      netPay: 3610,
      status: 'Paid',
      payslipId: 'PS-2023-12-001'
    },
    {
      month: 'November 2023',
      date: 'Nov 30, 2023',
      grossPay: 4500,
      deductions: 845,
      netPay: 3655,
      status: 'Paid',
      payslipId: 'PS-2023-11-001'
    },
    {
      month: 'October 2023',
      date: 'Oct 31, 2023',
      grossPay: 4500,
      deductions: 890,
      netPay: 3610,
      status: 'Paid',
      payslipId: 'PS-2023-10-001'
    },
    {
      month: 'September 2023',
      date: 'Sep 30, 2023',
      grossPay: 4500,
      deductions: 920,
      netPay: 3580,
      status: 'Paid',
      payslipId: 'PS-2023-09-001'
    },
    {
      month: 'August 2023',
      date: 'Aug 31, 2023',
      grossPay: 4300,
      deductions: 850,
      netPay: 3450,
      status: 'Paid',
      payslipId: 'PS-2023-08-001'
    }
  ];

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center">
              <i className="ri-history-line text-red-500"></i>
            </div>
            Payroll History
          </h2>
          <button className="text-red-400 hover:text-red-300 text-sm flex items-center gap-2">
            <div className="w-4 h-4 flex items-center justify-center">
              <i className="ri-external-link-line"></i>
            </div>
            View All
          </button>
        </div>
      </div>
      
      <div className="p-6">
        <div className="space-y-4">
          {payrollData.map((payroll, index) => (
            <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 hover:bg-gray-800/70 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-medium text-white">{payroll.month}</h3>
                  <p className="text-sm text-gray-400">{payroll.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="bg-green-500/20 text-green-400 px-2 py-1 rounded-full text-xs">
                    {payroll.status}
                  </span>
                  <button className="text-red-400 hover:text-red-300">
                    <div className="w-4 h-4 flex items-center justify-center">
                      <i className="ri-download-line"></i>
                    </div>
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Gross Pay</p>
                  <p className="text-white font-medium">${payroll.grossPay.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-400">Deductions</p>
                  <p className="text-white font-medium">${payroll.deductions.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-400">Net Pay</p>
                  <p className="text-green-400 font-medium">${payroll.netPay.toLocaleString()}</p>
                </div>
              </div>
              
              <div className="mt-3 pt-3 border-t border-gray-700">
                <p className="text-xs text-gray-500">Payslip ID: {payroll.payslipId}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
