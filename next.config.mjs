/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "55mb" } },
  async redirects() {
    return [
      { source: "/farmer/my-batches", destination: "/farmer/farm-management", permanent: false },
      { source: "/farmer/inventory", destination: "/farmer/farm-management?tab=profit", permanent: false },
      { source: "/farmer/breeds", destination: "/farmer/learn?tab=breeds", permanent: false },
      { source: "/farmer/faqs", destination: "/farmer/learn?tab=faqs", permanent: false },
      { source: "/farmer/articles", destination: "/farmer/learn?tab=articles", permanent: false },
      { source: "/farmer/estimate", destination: "/farmer/farm-management?tab=estimate", permanent: false },
      { source: "/farmer/premium", destination: "/farmer/farm-management?tab=payment", permanent: false },
      { source: "/guest/my-buy-posts", destination: "/guest/order-history", permanent: false },
      { source: "/guest/breeds", destination: "/guest/learn?tab=breeds", permanent: false },
      { source: "/guest/faqs", destination: "/guest/learn?tab=faqs", permanent: false },
      { source: "/guest/articles", destination: "/guest/learn?tab=articles", permanent: false },
      { source: "/admin/breeds", destination: "/admin/content-library", permanent: false },
      { source: "/admin/faqs", destination: "/admin/content-library", permanent: false },
      { source: "/admin/articles", destination: "/admin/content-library", permanent: false },
      { source: "/admin/estimate-settings", destination: "/admin/feed-medicine-config", permanent: false },
      { source: "/admin/medicine-config", destination: "/admin/feed-medicine-config", permanent: false },
    ];
  },
};

export default nextConfig;
