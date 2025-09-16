export default function PlansHeader({ setShowCreateModal }: { setShowCreateModal: (value: boolean) => void }) {
    return (
        <>
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Platform Plans</h1>
                    <p className="text-gray-400 mt-1">Manage subscription plans for gym administrators</p>
                </div>

                <div className="flex items-center gap-3">
                    <button className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg border border-gray-700 transition-colors">
                        <i className="ri-download-line w-4 h-4 flex items-center justify-center mr-2"></i>
                        Export Plans
                    </button>

                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap"
                    >
                        <i className="ri-add-line w-4 h-4 flex items-center justify-center mr-2"></i>
                        Create Plan
                    </button>
                </div>
            </div>


        </>
    );
}
