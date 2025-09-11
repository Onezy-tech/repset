
'use client';

export default function TaxDocuments() {
  const taxDocuments = [
    {
      name: 'W-2 Tax Form 2023',
      type: 'Annual Tax Document',
      date: 'Jan 31, 2024',
      size: '2.3 MB',
      status: 'Available',
      icon: 'ri-file-text-line'
    },
    {
      name: 'Tax Summary 2023',
      type: 'Annual Summary',
      date: 'Jan 15, 2024',
      size: '1.8 MB',
      status: 'Available',
      icon: 'ri-file-chart-line'
    },
    {
      name: '1099 Form 2023',
      type: 'Contract Work',
      date: 'Jan 31, 2024',
      size: '1.2 MB',
      status: 'Pending',
      icon: 'ri-file-paper-line'
    },
    {
      name: 'Benefits Statement 2023',
      type: 'Benefits Summary',
      date: 'Dec 31, 2023',
      size: '900 KB',
      status: 'Available',
      icon: 'ri-shield-check-line'
    }
  ];

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center">
              <i className="ri-file-list-line text-red-500"></i>
            </div>
            Tax Documents
          </h2>
          <button className="text-red-400 hover:text-red-300 text-sm flex items-center gap-2">
            <div className="w-4 h-4 flex items-center justify-center">
              <i className="ri-folder-open-line"></i>
            </div>
            All Documents
          </button>
        </div>
      </div>
      
      <div className="p-6">
        <div className="space-y-4">
          {taxDocuments.map((doc, index) => (
            <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 hover:bg-gray-800/70 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                    <i className={`${doc.icon} text-red-500`}></i>
                  </div>
                  <div>
                    <h3 className="font-medium text-white">{doc.name}</h3>
                    <p className="text-sm text-gray-400">{doc.type}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm text-gray-400">{doc.date}</p>
                    <p className="text-xs text-gray-500">{doc.size}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    doc.status === 'Available' 
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {doc.status}
                  </span>
                  {doc.status === 'Available' && (
                    <button className="text-red-400 hover:text-red-300">
                      <div className="w-4 h-4 flex items-center justify-center">
                        <i className="ri-download-line"></i>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 pt-6 border-t border-gray-800">
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 flex items-center justify-center mt-0.5">
                <i className="ri-information-line text-red-400"></i>
              </div>
              <div>
                <h4 className="text-red-400 font-medium">Tax Document Notice</h4>
                <p className="text-gray-400 text-sm mt-1">
                  All tax documents for 2023 will be available by January 31st, 2024. 
                  You will be notified via email when new documents are ready.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
