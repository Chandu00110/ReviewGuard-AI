
import { useEffect, useState } from "react";

import {
  getDashboardAnalytics,
  uploadReviewsCSV,
} from "../services/analyticsService";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";


const COLORS = {
  positive: "#16a34a",
  negative: "#dc2626",
  neutral: "#eab308",
};

function StatCard({ title, value, description }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">
        {title}
      </p>

      <h2 className="mt-2 text-3xl font-bold text-gray-900">
        {value ?? 0}
      </h2>

      <p className="mt-2 text-xs text-gray-500">
        {description}
      </p>
    </div>
  );
}


function CSVUpload({ organizationId, onImported }) {

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleUpload = async (event) => {

    event.preventDefault();

    if (!file) {
      setError("Please select a CSV file.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {

      const data = await uploadReviewsCSV(
        organizationId,
        file
      );

      setResult(data);
      setFile(null);

      event.target.reset();

      if (onImported) {
        onImported();
      }

    } catch (err) {

      setError(
        err.response?.data?.detail ||
        "CSV upload failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

      <h3 className="text-lg font-semibold text-gray-900">
        Import Reviews
      </h3>

      <p className="mt-1 text-sm text-gray-500">
        Upload a CSV file to import product reviews.
      </p>

      <form onSubmit={handleUpload} className="mt-4 space-y-4">

        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(event) =>
            setFile(event.target.files?.[0] || null)
          }
          className="block w-full rounded-lg border border-gray-300 p-2 text-sm"
        />

        <button
          type="submit"
          disabled={loading || !file}
          className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Uploading..." : "Upload CSV"}
        </button>

      </form>

      {error && (
        <p className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 rounded-lg bg-gray-50 p-4">

          <h4 className="font-semibold text-gray-800">
            Import completed
          </h4>

          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">

            <p className="text-sm">
              Total:
              <strong className="ml-1">
                {result.total_rows}
              </strong>
            </p>

            <p className="text-sm text-green-700">
              Successful:
              <strong className="ml-1">
                {result.successful_rows}
              </strong>
            </p>

            <p className="text-sm text-red-600">
              Failed:
              <strong className="ml-1">
                {result.failed_rows}
              </strong>
            </p>

            <p className="text-sm">
              Status:
              <strong className="ml-1">
                {result.status}
              </strong>
            </p>

          </div>

          {result.errors?.length > 0 && (
            <div className="mt-4">

              <h5 className="text-sm font-semibold text-red-700">
                Failed rows
              </h5>

              <div className="mt-2 max-h-40 overflow-y-auto">

                {result.errors.map((item, index) => (
                  <p
                    key={index}
                    className="mb-1 text-xs text-red-600"
                  >
                    Row {item.row}: {item.error}
                  </p>
                ))}

              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}


export default function Dashboard({ organizationId }) {

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {

    if (!organizationId) {
      setLoading(false);
      setData(null);
      return;
    }

    try {

      setLoading(true);
      setError("");

      const response = await getDashboardAnalytics(
        organizationId
      );

      setData(response);

    } catch (err) {

      setError(
        err.response?.data?.detail ||
        "Unable to load analytics."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [organizationId]);

  if (!organizationId) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        <h2 className="text-lg font-semibold">
          Select an organization
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Select an organization to view its analytics.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-5 text-red-700">
        {error}
        <button
          onClick={fetchAnalytics}
          className="ml-3 font-semibold underline"
        >
          Retry
        </button>
      </div>
    );
  }

  const overview = data?.overview || {};

  const sentimentData = (
    data?.sentiment_distribution || []
  ).filter((item) => item.count > 0);

  const riskData = (
    data?.risk_distribution || []
  );

  return (

    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Analytics Dashboard
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Review performance and product insights.
        </p>
      </div>

      {/* Overview cards */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total Products"
          value={overview.total_products}
          description="Products in this organization"
        />

        <StatCard
          title="Total Reviews"
          value={overview.total_reviews}
          description="Reviews stored in the system"
        />

        <StatCard
          title="Analysed Reviews"
          value={overview.analyzed_reviews}
          description="Reviews with completed sentiment analysis"
        />

        <StatCard
          title="High-Risk Reviews"
          value={overview.suspicious_reviews}
          description="Reviews classified as high risk"
        />

      </div>

      {/* Sentiment and risk charts */}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

          <h3 className="font-semibold text-gray-900">
            Sentiment Distribution
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Distribution of completed sentiment analyses.
          </p>

          <div className="mt-4 h-72">

            {sentimentData.length ? (

              <ResponsiveContainer width="100%" height="100%">

                <PieChart>

                  <Pie
                    data={sentimentData}
                    dataKey="count"
                    nameKey="sentiment"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >

                    {sentimentData.map((item) => (
                      <Cell
                        key={item.sentiment}
                        fill={COLORS[item.sentiment] || "#64748b"}
                      />
                    ))}

                  </Pie>

                  <Tooltip />
                  <Legend />

                </PieChart>

              </ResponsiveContainer>

            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">
                No sentiment analysis data available.
              </div>
            )}

          </div>

        </div>


        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

          <h3 className="font-semibold text-gray-900">
            Suspicious Review Risk
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Distribution of completed risk assessments.
          </p>

          <div className="mt-4 h-72">

            <ResponsiveContainer width="100%" height="100%">

              <BarChart data={riskData}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="risk_level" />

                <YAxis allowDecimals={false} />

                <Tooltip />

                <Bar
                  dataKey="count"
                  fill="#6366f1"
                  radius={[5, 5, 0, 0]}
                />

              </BarChart>

            </ResponsiveContainer>

          </div>

        </div>

      </div>

      {/* Review trends */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

        <h3 className="font-semibold text-gray-900">
          Review Trends
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          Reviews created over the last 30 days.
        </p>

        <div className="mt-4 h-72">

          {data.review_trends?.length ? (

            <ResponsiveContainer width="100%" height="100%">

              <LineChart data={data.review_trends}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                />

                <YAxis allowDecimals={false} />

                <Tooltip />

                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#0e7c66"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                />

              </LineChart>

            </ResponsiveContainer>

          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-500">
              No review trend data available.
            </div>
          )}

        </div>

      </div>

      {/* Product performance */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

        <h3 className="font-semibold text-gray-900">
          Product Performance
        </h3>

        <div className="mt-4 overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="border-b bg-gray-50 text-gray-600">

              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Review Count</th>
              </tr>

            </thead>

            <tbody>

              {data.product_performance.map((product) => (

                <tr
                  key={product.product_id}
                  className="border-b last:border-0"
                >

                  <td className="px-4 py-3 font-medium text-gray-800">
                    {product.product_name}
                  </td>

                  <td className="px-4 py-3">
                    {product.review_count}
                  </td>

                </tr>

              ))}

              {!data.product_performance.length && (
                <tr>
                  <td
                    colSpan="2"
                    className="px-4 py-6 text-center text-gray-500"
                  >
                    No product data available.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

      </div>

      {/* Product issues */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

        <h3 className="font-semibold text-gray-900">
          Frequently Reported Product Problems
        </h3>

        <div className="mt-4 overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="border-b bg-gray-50 text-gray-600">

              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Problem</th>
                <th className="px-4 py-3">Reviews</th>
                <th className="px-4 py-3">Negative Reviews</th>
                <th className="px-4 py-3">Severity</th>
              </tr>

            </thead>

            <tbody>

              {data.top_issues.map((issue, index) => (

                <tr
                  key={`${issue.product_id}-${issue.issue_name}-${index}`}
                  className="border-b last:border-0"
                >

                  <td className="px-4 py-3">
                    {issue.product_name}
                  </td>

                  <td className="px-4 py-3 font-medium">
                    {issue.issue_name}
                  </td>

                  <td className="px-4 py-3">
                    {issue.review_count}
                  </td>

                  <td className="px-4 py-3">
                    {issue.negative_review_count}
                  </td>

                  <td className="px-4 py-3">

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        issue.severity === "high"
                          ? "bg-red-100 text-red-700"
                          : issue.severity === "medium"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {issue.severity}
                    </span>

                  </td>

                </tr>

              ))}

              {!data.top_issues.length && (
                <tr>
                  <td
                    colSpan="5"
                    className="px-4 py-6 text-center text-gray-500"
                  >
                    No product problems have been detected yet.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

      </div>

      {/* CSV upload */}

      <CSVUpload
        organizationId={organizationId}
        onImported={fetchAnalytics}
      />

    </div>
  );
}
