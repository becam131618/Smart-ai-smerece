# Kiểm tra trước khi dùng kế hoạch

02B ban đầu đạt 1/7 khi thiếu gợi ý. Không có thí nghiệm cô lập từng biến nên các nhân tố sau là chẩn đoán kỹ thuật, không phải ước lượng nhân quả.

| Nhóm | Quan sát và cách xử lý |
|---|---|
| A · Model | 0.5B hay nhầm ý định và chọn lại một nhãn cho các câu khác nhau. Chưa chọn làm Giám đốc tự chủ. |
| B · Prompt | Sao chép roomHint và modeHint đo khả năng tuân theo gợi ý. Chế độ thử nghiệm mới không có hai trường đó hoặc chuỗi đáp án. |
| C · Context | Lọc từ vựng bảo vệ bí mật nhưng mất ngữ cảnh, tên sản phẩm và sắc thái phủ định. Giữ thứ tự và tối đa 80 từ cho phép, chỉ gửi cờ có hạn/vốn. |
| D · Schema | Enum một lựa chọn không đo suy luận. Nhánh mới dùng danh mục chung 16 đầu ra, 4 hình thức và 7 rủi ro. Không có trường tự cấp quyền. |
| E · Danh mục | Trước đây web có thể thiếu code. Tách giao diện riêng khỏi website hoàn chỉnh. Chưa có nhân viên lập trình tự động. |
| F · Quy tắc | Chuẩn hóa đơn vị tiền, kỳ hạn, từ chối mâu thuẫn, tách hai phòng, nhận diện thiếu chứng cứ. Không hiểu hết số viết bằng chữ, khoảng giá hay lỗi chính tả. |
| G · Đầu ra | Tối đa 240 token, 32 KiB. Văn bản giải thích tự do khó xác minh. AI chọn rủi ro, hệ thống diễn đạt bằng câu có kiểm soát. Chưa chứng minh lý do sâu. |
| H · Phần cứng | Hai CPU, không GPU. Máy bận có thể tăng độ trễ. Không có bằng chứng RAM hay timeout là nguyên nhân chính của 1/7. |

## Từ yêu cầu tới duyệt

1. Người dùng tạo mục tiêu 02A, xác nhận phòng nếu nhận diện chưa rõ. Trước chọn bản nháp có thể sửa toàn văn ngay trong mục tiêu, lưu phiên bản mới. Nhật ký giữ yêu cầu trước, không đổi ID hay đặt lại lượt. Các trường có cấu trúc vẫn giữ nguyên. Không dùng để đổi phòng, sửa hình thức hoặc ngân sách đã khóa.
2. Cùng một adapter có hai lựa chọn thủ công. Chế độ có gợi ý giữ cơ chế 02B với bộ kiểm tra mới. Chế độ không gợi ý thử nghiệm dự đoán đầu ra cuối, hình thức và rủi ro. Máy chủ ánh xạ phòng từ loại việc, đối chiếu với mục tiêu và mở rộng phụ thuộc có nhãn. Không có chuyển chế độ khi gặp lỗi.
3. Thiết kế mới trọn gói cần tiếp nhận, đặc tả, UI/UX, lập trình, kiểm thử và bàn giao dự kiến. Chỉnh UI không mặc định làm lại website. Tìm hàng cần nguồn và phân tích, Affiliate kiểm tra hoa hồng, tự bán xem tồn kho. Nội dung là nháp, lịch chỉ là dự kiến, không có công cụ đăng thật. Yêu cầu chỉ Marketing không cần tìm nguồn.
4. Kiểm tra thứ tự, vai trò, quyền, hạn mức và phiên bản trước khi ghi. Chỉ chấp nhận đầu ra đáp ứng phạm vi. Bản nháp có thể bị loại vì rủi ro không liên quan. Lỗi incomplete không cấp quyền áp dụng. Người dùng chọn rồi duyệt riêng. Quy trình 02A thủ công độc lập vẫn cần duyệt.
5. Không dùng kiểm tra ngôn ngữ để cấp quyền. Studio không gửi nhật ký, dữ liệu chuyển giao hoặc hồ sơ nguyên bản vào prompt. Không coi từ khóa là bộ phát hiện hoàn chỉnh. Nội dung ngoài danh mục hoặc chưa phân loại cần người kiểm tra.

Điều kiện hoàn thành áp dụng cho đề cương nội bộ. Không có chứng nhận sản phẩm thực, đăng bài, lập trình hay triển khai. Tiêu chí đọc ở [hồ sơ](AGENT_CAPABILITIES.md). Xem [phép đo](MODEL_EVALUATION.md).
