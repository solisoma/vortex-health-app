import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-page-bg font-sans dark:bg-page-bg">
  <header className="fixed top-0 w-full bg-nav-blue text-text-heading py-3 shadow-md z-50">
          <div className="px-6 flex justify-between items-center max-w-7xl mx-auto">
            <div className="flex items-center gap-2">
              <span className="text-xl font-semibold">Vortex AI</span>
            </div>
            <div className="flex items-center gap-4">
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-blue-800">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Analysis
              </button>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-status-green rounded-full"></div>
                <span>Online</span>
              </div>
              <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-700">
                U
              </div>
            </div>
          </div>
        </header>
    </div>  
  );
}
