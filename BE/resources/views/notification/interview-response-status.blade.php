<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Phản hồi phỏng vấn</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #f4f4f4;
            color: #333;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
        }
        .container {
            background-color: #fff;
            padding: 40px;
            border-radius: 8px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
            text-align: center;
            max-width: 500px;
        }
        h1 {
            color: #0056b3;
            margin-bottom: 20px;
        }
        p {
            font-size: 1.1em;
            margin-bottom: 20px;
        }
        .success {
            color: #28a745;
            font-weight: bold;
        }
        .warning {
            color: #ffc107;
            font-weight: bold;
        }
        .error {
            color: #dc3545;
            font-weight: bold;
        }
        .response-text {
            text-transform: capitalize;
        }
    </style>
</head>
<body>
    <div class="container">
        @if ($status === 'success')
            <h1>Phản hồi phỏng vấn của bạn đã được ghi nhận!</h1>
            <p>Bạn đã <span class="success response-text">{{ $response === 'accepted' ? 'chấp nhận' : ($response === 'rejected' ? 'từ chối' : 'phản hồi') }}</span> lời mời phỏng vấn.</p>
            <p>Chúng tôi sẽ thông báo cho nhà tuyển dụng về phản hồi của bạn.</p>
            <p>Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi!</p>
        @elseif ($status === 'already_responded')
            <h1>Bạn đã phản hồi lời mời phỏng vấn này rồi.</h1>
            <p>Trạng thái phản hồi hiện tại của bạn là: <span class="warning response-text">{{ $response === 'accepted' ? 'chấp nhận' : ($response === 'rejected' ? 'từ chối' : 'chưa phản hồi') }}</span>.</p>
            <p>Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ nhà tuyển dụng.</p>
        @else
            <h1>Có lỗi xảy ra!</h1>
            <p>Chúng tôi không thể xử lý phản hồi của bạn. Vui lòng thử lại sau hoặc liên hệ bộ phận hỗ trợ.</p>
        @endif
    </div>
</body>
</html>
