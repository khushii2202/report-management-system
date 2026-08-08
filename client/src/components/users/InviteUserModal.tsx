import { useState } from "react";
import { Modal, Form, Input, Select, message, Alert } from "antd";
import { makeRequest, ApiError } from "../../api/makeRequest";
import { HTTP, API_ENDPOINTS } from "../../api/endpoints";
import { InvitePayload, Role } from "../../types/user";

interface InviteUserModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

export const InviteUserModal = ({
  open,
  onCancel,
  onSuccess,
}: InviteUserModalProps) => {
  const [form] = Form.useForm<InvitePayload>();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFinish = async (values: InvitePayload) => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await makeRequest<{ data: { inviteLink: string } }>({
        method: HTTP.POST,
        url: API_ENDPOINTS.INVITE_USER,
        data: values,
      });

      Modal.success({
        title: "Invite Created Successfully",
        content: (
          <div className="mt-4">
            <p className="mb-2 text-gray-600">
              Share this secure link with <strong>{values.email}</strong>. It
              expires in 24 hours.
            </p>
            <Input
              readOnly
              value={response.data.inviteLink}
              onFocus={(e) => e.target.select()}
              addonAfter={
                <span
                  className="cursor-pointer text-blue-500 hover:text-blue-700"
                  onClick={() => {
                    navigator.clipboard.writeText(response.data.inviteLink);
                    message.success("Copied to clipboard!");
                  }}>
                  Copy
                </span>
              }
            />
          </div>
        ),
        width: 500,
      });

      form.resetFields();
      onSuccess();
    } catch (err: any) {
      const apiError = err as ApiError;

      // Handle specific edge cases per spec A.4
      let displayError = "Failed to send invite. Please try again.";
      if (apiError.message?.toLowerCase().includes("user already exists")) {
        displayError = "This person is already a member of this workspace.";
      } else if (apiError.message?.toLowerCase().includes("pending invite")) {
        displayError = "An invite is already pending for this email.";
      } else if (apiError.message) {
        displayError = apiError.message;
      }

      setErrorMsg(displayError);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    setErrorMsg(null);
    onCancel();
  };

  return (
    <Modal
      title="Invite User"
      open={open}
      onCancel={handleCancel}
      confirmLoading={loading}
      onOk={() => form.submit()}
      okText="Send Invite"
      cancelButtonProps={{ disabled: loading }}
      maskClosable={!loading}
      closable={!loading}>
      {errorMsg && (
        <Alert message={errorMsg} type="error" showIcon className="mb-4" />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{ role: "viewer" as Role }}>
        <Form.Item
          name="email"
          label="Email Address"
          rules={[
            { required: true, message: "Please enter an email address" },
            { type: "email", message: "Please enter a valid email address" },
          ]}>
          <Input placeholder="colleague@example.com" disabled={loading} />
        </Form.Item>

        <Form.Item
          name="role"
          label="Role"
          rules={[{ required: true, message: "Please select a role" }]}>
          <Select disabled={loading}>
            <Select.Option value="admin">Admin</Select.Option>
            <Select.Option value="editor">Editor</Select.Option>
            <Select.Option value="viewer">Viewer</Select.Option>
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );
};
