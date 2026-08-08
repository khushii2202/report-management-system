import { useEffect, useState } from "react";
import { Card, Typography, Row, Col, Statistic, Skeleton, message, Select } from "antd";
import {
  FileTextOutlined,
  HddOutlined,
  UserOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
import { useAuthStore } from "../store/authStore";
import { reportApi, ReportSummary } from "../api/reportApi";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const { Title, Text } = Typography;

const formatBytes = (bytes: number, decimals = 2) => {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

export const Dashboard = () => {
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);
  
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<number>(30);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        if (!summary) setLoading(true);
        const res = await reportApi.getSummary(days);
        setSummary(res.data);
      } catch (error: any) {
        if (error.response?.status !== 403) {
          message.error("Failed to load dashboard metrics");
        }
      } finally {
        setLoading(false);
      }
    };

    const canViewMetrics = user?.role === "admin" || user?.role === "owner";
    if (canViewMetrics) {
      fetchSummary();
    } else {
      setLoading(false);
    }
  }, [user, days]);

  const canViewMetrics = user?.role === "admin" || user?.role === "owner";

  if (!canViewMetrics) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4 pt-20">
        <Title level={3}>Welcome, {user?.email}</Title>
        <Text type="secondary">You are logged into {tenant?.tenantName}</Text>
        <Text>As a {user?.role}, you don't have access to the metrics dashboard.</Text>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Title level={2} style={{ margin: 0 }}>
          Dashboard
        </Title>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <Skeleton loading={loading} active>
              <Statistic
                title="Total Files"
                value={summary?.totalFiles || 0}
                prefix={<FileTextOutlined className="text-blue-500 mr-2" />}
              />
            </Skeleton>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <Skeleton loading={loading} active>
              <Statistic
                title="Storage Used"
                value={formatBytes(summary?.totalStorageBytes || 0)}
                prefix={<HddOutlined className="text-purple-500 mr-2" />}
              />
            </Skeleton>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <Skeleton loading={loading} active>
              <Statistic
                title="Active Users"
                value={summary?.activeUsers || 0}
                prefix={<UserOutlined className="text-green-500 mr-2" />}
              />
            </Skeleton>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="shadow-sm">
            <Skeleton loading={loading} active>
              <Statistic
                title="Jobs Queued"
                value={summary?.jobsQueued || 0}
                prefix={<ClockCircleOutlined className="text-orange-500 mr-2" />}
              />
            </Skeleton>
          </Card>
        </Col>
      </Row>

      <Card 
        bordered={false} 
        className="shadow-sm"
        title={`Upload History (Last ${days} Days)`}
        extra={
          <Select 
            value={days} 
            onChange={setDays} 
            style={{ width: 120 }}
            options={[
              { value: 7, label: 'Last Week' },
              { value: 15, label: 'Last 15 Days' },
              { value: 30, label: 'Last 30 Days' },
            ]}
          />
        }
      >
        <Skeleton loading={loading} active paragraph={{ rows: 10 }}>
          <div className="h-[300px] w-full mt-4">
            {summary?.filesPerDay && summary.filesPerDay.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={summary.filesPerDay}
                  margin={{
                    top: 10,
                    right: 30,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1677ff" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#1677ff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => {
                      const d = new Date(val);
                      return `${d.getMonth()+1}/${d.getDate()}`;
                    }}
                  />
                  <YAxis allowDecimals={false} />
                  <Tooltip 
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="count" 
                    stroke="#1677ff" 
                    fillOpacity={1} 
                    fill="url(#colorCount)" 
                    name="Files Uploaded"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">
                No data available
              </div>
            )}
          </div>
        </Skeleton>
      </Card>
    </div>
  );
};
