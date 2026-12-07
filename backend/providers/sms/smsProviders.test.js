const https = require("https");
const { EventEmitter } = require("events");
const ConsoleSmsProvider = require("./ConsoleSmsProvider");
const Msg91SmsProvider = require("./Msg91SmsProvider");
const TwilioSmsProvider = require("./TwilioSmsProvider");
const { getSmsProvider } = require("./index");

function mockHttpsRequest(statusCode, responseBody) {
  return jest.spyOn(https, "request").mockImplementation((_urlOrOpts, optsOrCb, maybeCb) => {
    const cb = typeof optsOrCb === "function" ? optsOrCb : maybeCb;
    const res = new EventEmitter();
    res.statusCode = statusCode;
    const req = new EventEmitter();
    req.write = jest.fn();
    req.end = jest.fn(() => {
      cb(res);
      res.emit("data", responseBody);
      res.emit("end");
    });
    return req;
  });
}

describe("SMS Providers (Console, MSG91, Twilio)", () => {
  afterEach(() => jest.restoreAllMocks());

  it("ConsoleSmsProvider sends OTP and SMS safely", async () => {
    const provider = new ConsoleSmsProvider();
    const otpRes = await provider.sendOtp("+919876543210", "123456");
    expect(otpRes.success).toBe(true);
    const smsRes = await provider.sendSms("+919876543210", "SOS Alert");
    expect(smsRes.success).toBe(true);
  });

  it("Msg91SmsProvider sends OTP and SMS when configured", async () => {
    const provider = new Msg91SmsProvider({ authKey: "test-key", templateId: "tpl-1" });
    mockHttpsRequest(200, JSON.stringify({ request_id: "req-1" }));

    const otpRes = await provider.sendOtp("+919876543210", "654321");
    expect(otpRes.success).toBe(true);

    const smsRes = await provider.sendSms("+919876543210", "Emergency test");
    expect(smsRes.success).toBe(true);
  });

  it("Msg91SmsProvider rejects when authKey is missing", async () => {
    const provider = new Msg91SmsProvider({ authKey: "" });
    await expect(provider.sendOtp("+919876543210", "123456")).rejects.toThrow("MSG91_AUTH_KEY");
    await expect(provider.sendSms("+919876543210", "Hi")).rejects.toThrow("MSG91_AUTH_KEY");
  });

  it("TwilioSmsProvider sends OTP and SMS when configured", async () => {
    const provider = new TwilioSmsProvider({
      accountSid: "AC123",
      authToken: "tok123",
      fromNumber: "+15550000",
    });
    mockHttpsRequest(201, JSON.stringify({ sid: "SM123" }));

    const otpRes = await provider.sendOtp("9876543210", "112233");
    expect(otpRes.success).toBe(true);
    expect(otpRes.messageId).toBe("SM123");
  });

  it("TwilioSmsProvider rejects when credentials are missing", async () => {
    const provider = new TwilioSmsProvider({});
    await expect(provider.sendSms("+919876543210", "Test")).rejects.toThrow("Twilio credentials");
  });

  it("getSmsProvider defaults to console", () => {
    const provider = getSmsProvider();
    expect(provider.name).toBe("console");
  });
});
