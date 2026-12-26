import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchMedia, isPublicMediaUrl } from "./media-fetch.mjs";

const redirectTo = (location) => new Response(null, { status: 302, headers: { location } });

test("only public HTTP(S) hosts pass the download policy", () => {
  for (const url of [
    "https://cdn.example.com/a.mp3",
    "http://93.184.216.34/a.mp3",
    "https://[2606:4700::1111]/a.mp3",
  ])
    assert.equal(isPublicMediaUrl(url), true, url);
  for (const url of [
    "file:///etc/passwd",
    "not a url",
    "http://LOCALHOST/a",
    "http://localhost./a",
    "http://printer.local/a",
    "http://127.0.0.1/a",
    "http://2130706433/a", // 127.0.0.1 as one number
    "http://0x7f.1/a", // 127.0.0.1 in hexadecimal
    "http://169.254.169.254/latest/meta-data", // cloud metadata service
    "http://[::1]/a",
    "http://[::ffff:127.0.0.1]/a", // IPv4 loopback inside IPv6
    "http://[fd00::1]/a",
  ])
    assert.equal(isPublicMediaUrl(url), false, url);
});

test("a redirect to a private host is refused before it is requested", async () => {
  const asked = [];
  const fetchImpl = async (url) => {
    asked.push(url);
    return redirectTo("http://169.254.169.254/latest/meta-data");
  };
  await assert.rejects(fetchMedia("https://cdn.example.com/a.mp3", { fetchImpl }), /not public/);
  assert.deepEqual(asked, ["https://cdn.example.com/a.mp3"]);
});

test("a relative redirect is followed, a redirect loop is not", async () => {
  const fetchImpl = async (url) => (url.endsWith("/a") ? redirectTo("/b") : new Response("sound"));
  const response = await fetchMedia("https://cdn.example.com/a", { fetchImpl });
  assert.equal(await response.text(), "sound");

  const loop = async () => redirectTo("/a");
  await assert.rejects(fetchMedia("https://cdn.example.com/a", { fetchImpl: loop }), /redirect limit/);
});
