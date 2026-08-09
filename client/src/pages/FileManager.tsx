import { useState, useEffect } from "react";
import {
  Typography,
  Button,
  Card,
  Tooltip,
  Table,
  Tag,
  Modal,
  Upload,
  message,
  Space,
  Input,
  Select,
} from "antd";
import {
  UploadOutlined,
  DeleteOutlined,
  DownloadOutlined,
  InboxOutlined,
  ReloadOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { useAuthStore } from "../store/authStore";
import { ConfirmActionModal } from "../components/common/ConfirmActionModal";
import { CAN_UPLOAD, CAN_DELETE_FILES } from "../constants/permissions";
import { Role } from "../types/user";
import { fileApi } from "../api/fileApi";
import { FileItem } from "../types/file";
import { useSocket } from "../hooks/useSocket";
import { useDebounce } from "../hooks/useDebounce";

const { Title } = Typography;
const { Dragger } = Upload;

export const FileManager = () => {
  const currentUser = useAuthStore((state) => state.user);
  const socket = useSocket();

  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploadModalVisible, setIsUploadModalVisible] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Pagination & Sorting & Search
  const [currentPage, setCurrentPage] = useState(1);
  const [totalFiles, setTotalFiles] = useState(0);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [filterStatus, setFilterStatus] = useState<string | undefined>(
    undefined,
  );
  const [filterType, setFilterType] = useState<string | undefined>(undefined);
  const [filterUploadedBy, setFilterUploadedBy] = useState<string | undefined>(
    undefined,
  );
  const debouncedUploadedBy = useDebounce(filterUploadedBy, 500);
  const pageSize = 10;

  const canUpload = currentUser
    ? CAN_UPLOAD.includes(currentUser.role as Role)
    : false;
  const canDelete = currentUser
    ? CAN_DELETE_FILES.includes(currentUser.role as Role)
    : false;

  const fetchFiles = async (page = 1) => {
    try {
      setLoading(true);
      const res = await fileApi.listFiles(
        page,
        pageSize,
        debouncedSearch,
        sortBy,
        sortOrder,
        filterStatus,
        filterType,
        debouncedUploadedBy,
      );
      setFiles(res.data.files);
      setTotalFiles(res.data.total);
      setCurrentPage(page);
    } catch (error: any) {
      message.error(error.message || "Failed to load files");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles(currentPage);
  }, [
    debouncedSearch,
    sortBy,
    sortOrder,
    currentPage,
    filterStatus,
    filterType,
    debouncedUploadedBy,
    refreshKey,
  ]);

  // Listen for socket events to update file statuses in real-time
  useEffect(() => {
    if (!socket) return;

    const handleStatusChanged = (data: {
      fileId: string;
      status: string;
      metadata?: any;
    }) => {
      setFiles((prevFiles) =>
        prevFiles.map((file) => {
          if (file.id === data.fileId) {
            return {
              ...file,
              status: data.status as any,
              metadata: data.metadata || file.metadata,
            };
          }
          return file;
        }),
      );

      if (data.status === "processed") {
        message.success("A file has finished processing!");
        setRefreshKey((prev) => prev + 1);
      } else if (data.status === "failed") {
        message.error("A file failed to process.");
      }
    };

    socket.on("file:statusChanged", handleStatusChanged);

    return () => {
      socket.off("file:statusChanged", handleStatusChanged);
    };
  }, [socket]);

  const handleDelete = async (fileId: string) => {
    try {
      await fileApi.deleteFile(fileId);
      message.success("File deleted successfully");
      fetchFiles(currentPage);
    } catch (error: any) {
      message.error(error.message || "Failed to delete file");
    } finally {
      setFileToDelete(null);
    }
  };

  const handleDownload = async (fileId: string) => {
    try {
      const res = await fileApi.downloadFile(fileId);
      // Open presigned URL in a new tab
      window.open(res.data.url, "_blank");
    } catch (error: any) {
      message.error(error.message || "Failed to generate download link");
    }
  };

  const handleRetry = async (jobId: string) => {
    try {
      await fileApi.retryJob(jobId);
      message.success("Job re-queued successfully");
      fetchFiles(currentPage);
    } catch (error: any) {
      message.error(error.message || "Failed to retry job");
    }
  };

  const uploadProps = {
    name: "file",
    multiple: false,
    customRequest: async (options: any) => {
      const { file, onSuccess, onError, onProgress } = options;
      try {
        setUploading(true);
        await fileApi.uploadFile(file, (progressEvent: any) => {
          if (progressEvent.total) {
            const percent = Math.floor(
              (progressEvent.loaded / progressEvent.total) * 100,
            );
            onProgress({ percent });
          }
        });
        onSuccess("ok");
        message.success(`${file.name} uploaded successfully.`);
        setIsUploadModalVisible(false);
        fetchFiles(1); // Refresh to show pending file
      } catch (error: any) {
        onError(error);
        message.error(error.message || "File upload failed.");
      } finally {
        setUploading(false);
      }
    },
    accept: ".pdf,.docx,.png,.jpg,.jpeg",
  };

  const columns = [
    {
      title: "Preview",
      key: "preview",
      render: (record: FileItem) => {
        if (record.thumbnailUrl) {
          return (
            <img
              src={record.thumbnailUrl}
              alt="Thumbnail"
              style={{
                width: 40,
                height: 40,
                objectFit: "cover",
                borderRadius: 4,
                cursor: "pointer",
              }}
              onClick={() => handleDownload(record.id)}
            />
          );
        }
        return (
          <FileTextOutlined
            style={{ fontSize: 24, color: "#bfbfbf", cursor: "pointer" }}
            onClick={() => handleDownload(record.id)}
          />
        );
      },
    },
    {
      title: "File Name",
      dataIndex: "originalName",
      key: "originalName",
      sorter: true,
    },
    {
      title: "Size",
      key: "sizeBytes",
      sorter: true,
      render: (record: FileItem) => {
        const kb = record.sizeBytes / 1024;
        if (kb > 1024) return `${(kb / 1024).toFixed(2)} MB`;
        return `${kb.toFixed(2)} KB`;
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => {
        let color = "default";
        if (status === "processed") color = "success";
        if (status === "processing") color = "processing";
        if (status === "failed") color = "error";
        if (status === "pending") color = "warning";
        return <Tag color={color}>{status.toUpperCase()}</Tag>;
      },
    },
    {
      title: "Pages",
      key: "pages",
      render: (record: FileItem) => {
        if (record.metadata?.pages) return record.metadata.pages;
        return "-";
      },
    },
    {
      title: "Uploaded At",
      dataIndex: "createdAt",
      key: "createdAt",
      sorter: true,
      render: (date: string) => new Date(date).toLocaleString(),
    },
    {
      title: "Uploaded By",
      key: "uploadedBy",
      render: (record: FileItem) => record.uploadedBy?.email || "-",
    },
    {
      title: "Actions",
      key: "actions",
      render: (record: FileItem) => (
        <Space size="middle">
          <Button
            type="link"
            icon={<DownloadOutlined />}
            onClick={() => handleDownload(record.id)}>
            Download
          </Button>
          {record.status === "failed" &&
            record.jobs &&
            record.jobs.length > 0 && (
              <Button
                type="link"
                icon={<ReloadOutlined />}
                onClick={() => handleRetry(record.jobs![0].id)}>
                Retry
              </Button>
            )}
          <Tooltip title={!canDelete ? "You don't have permission" : ""}>
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              disabled={!canDelete}
              onClick={() => setFileToDelete(record.id)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <Title level={2} style={{ margin: 0 }}>
          File Manager
        </Title>
        <div className="flex flex-wrap items-center gap-4">
          <Input.Search
            placeholder="Search by file name..."
            allowClear
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            style={{ width: 250 }}
          />
          <Select
            placeholder="Status"
            allowClear
            style={{ width: 120 }}
            onChange={(val) => {
              setFilterStatus(val);
              setCurrentPage(1);
            }}>
            <Select.Option value="pending">Pending</Select.Option>
            <Select.Option value="processing">Processing</Select.Option>
            <Select.Option value="processed">Processed</Select.Option>
            <Select.Option value="failed">Failed</Select.Option>
          </Select>
          <Select
            placeholder="Type"
            allowClear
            style={{ width: 120 }}
            onChange={(val) => {
              setFilterType(val);
              setCurrentPage(1);
            }}>
            <Select.Option value="image">Image</Select.Option>
            <Select.Option value="application/pdf">PDF</Select.Option>
            <Select.Option value="application/vnd">Word</Select.Option>
          </Select>
          <Input
            placeholder="Uploaded By (Email)"
            allowClear
            style={{ width: 180 }}
            onChange={(e) => {
              setFilterUploadedBy(e.target.value);
              setCurrentPage(1);
            }}
          />
          <Tooltip
            title={
              !canUpload ? "You don't have permission to upload files" : ""
            }>
            <Button
              type="primary"
              icon={<UploadOutlined />}
              disabled={!canUpload}
              onClick={() => setIsUploadModalVisible(true)}>
              Upload File
            </Button>
          </Tooltip>
        </div>
      </div>

      <Card>
        <Table
          dataSource={files}
          columns={columns}
          rowKey="id"
          scroll={{ x: "max-content", y: "calc(100vh - 400px)" }}
          loading={loading}
          pagination={{
            current: currentPage,
            pageSize,
            total: totalFiles,
          }}
          onChange={(pagination, filters, sorter: any) => {
            const page = pagination.current || 1;
            setCurrentPage(page);
            if (sorter.order) {
              setSortBy(sorter.field as string);
              setSortOrder(sorter.order === "ascend" ? "asc" : "desc");
            } else {
              setSortBy("createdAt");
              setSortOrder("desc");
            }
          }}
        />
      </Card>

      <Modal
        title="Upload File"
        open={isUploadModalVisible}
        onCancel={() => setIsUploadModalVisible(false)}
        footer={null}
        destroyOnClose>
        <Dragger {...uploadProps} disabled={uploading}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">
            Click or drag file to this area to upload
          </p>
          <p className="ant-upload-hint">
            Supports single upload. Strictly prohibited from uploading company
            data or other banned files. Accepted: PDF, DOCX, PNG, JPG (Max:
            10MB).
          </p>
        </Dragger>
      </Modal>

      <ConfirmActionModal
        open={!!fileToDelete}
        title="Delete File"
        content="Are you sure you want to delete this file?"
        danger={true}
        onConfirm={() => {
          if (fileToDelete) handleDelete(fileToDelete);
        }}
        onCancel={() => setFileToDelete(null)}
      />
    </div>
  );
};
