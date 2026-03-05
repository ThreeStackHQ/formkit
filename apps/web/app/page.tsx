export default function Home() {
  return (
    <main className="min-h-screen bg-teal-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-teal-700 mb-4">FormKit ⚡</h1>
        <p className="text-xl text-gray-600 mb-8">The simplest form backend for your projects</p>
        <div className="flex gap-4 justify-center">
          <a
            href="/signup"
            className="bg-teal-600 text-white px-8 py-3 rounded-lg hover:bg-teal-700 font-medium"
          >
            Get Started
          </a>
          <a
            href="/login"
            className="border border-teal-600 text-teal-600 px-8 py-3 rounded-lg hover:bg-teal-50 font-medium"
          >
            Sign In
          </a>
        </div>
      </div>
    </main>
  );
}
