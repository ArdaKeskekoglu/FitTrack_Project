using System.Text.Json;

namespace FitTrack.Tests.Unit;

public sealed class SubmissionAndDocsContractTests
{
    [Fact]
    public void RepositoryRoot_ContainsAllMandatoryAssignmentFiles_AndExcludesDotEnv()
    {
        var repoRoot = FindRepositoryRoot();

        string[] requiredPaths =
        [
            "SUBMISSION.json",
            "README.md",
            "AGENTS.md",
            "Dockerfile",
            "docker-compose.yml",
            ".env.example",
            Path.Combine(".github", "workflows", "ci.yml"),
            Path.Combine("docs", "01_PRD.md"),
            Path.Combine("docs", "02_ARCHITECTURE.md"),
            Path.Combine("docs", "03_AI_WORKFLOW.md"),
            Path.Combine("docs", "04_TEST_REPORT.md")
        ];

        foreach (var relativePath in requiredPaths)
        {
            var fullPath = Path.Combine(repoRoot, relativePath);
            Assert.True(File.Exists(fullPath), $"Mandatory file is missing: {relativePath}");
        }

        Assert.True(Directory.Exists(Path.Combine(repoRoot, "src")));
        Assert.True(Directory.Exists(Path.Combine(repoRoot, "tests")));

        var gitignoreContent = File.ReadAllText(Path.Combine(repoRoot, ".gitignore"));
        Assert.Contains(".env", gitignoreContent, StringComparison.Ordinal);
    }

    [Fact]
    public void SubmissionJson_ConformsToMandatoryAssignmentSchemaAndTeamRules()
    {
        var repoRoot = FindRepositoryRoot();
        var submissionJson = File.ReadAllText(Path.Combine(repoRoot, "SUBMISSION.json"));

        using var doc = JsonDocument.Parse(submissionJson);
        var root = doc.RootElement;
        Assert.Equal(JsonValueKind.Object, root.ValueKind);

        var projectName = GetRequiredString(root, "project_name");
        Assert.False(string.IsNullOrWhiteSpace(projectName));

        var liveUrl = GetRequiredString(root, "live_url");
        var healthEndpoint = GetRequiredString(root, "health_endpoint");
        AssertNotLocalhost(liveUrl);
        AssertNotLocalhost(healthEndpoint);

        var repoUrl = GetRequiredString(root, "repo_url");
        Assert.StartsWith("https://github.com/", repoUrl, StringComparison.OrdinalIgnoreCase);

        var ciRunUrl = GetRequiredString(root, "ci_run_url");
        if (!string.IsNullOrEmpty(ciRunUrl))
        {
            Assert.Contains("/actions/runs/", ciRunUrl, StringComparison.OrdinalIgnoreCase);
        }

        _ = GetRequiredString(root, "demo_video_url");

        Assert.True(root.TryGetProperty("demo_timestamps", out var timestamps));
        Assert.Equal(JsonValueKind.Object, timestamps.ValueKind);
        _ = GetRequiredString(timestamps, "live_product_walkthrough");
        _ = GetRequiredString(timestamps, "core_logic_and_error_case");
        _ = GetRequiredString(timestamps, "ci_cd_and_ai_workflow");

        Assert.True(root.TryGetProperty("tech_stack", out var techStack));
        Assert.Equal(JsonValueKind.Array, techStack.ValueKind);
        Assert.True(techStack.GetArrayLength() >= 5);

        Assert.True(root.TryGetProperty("ai_tools_used", out var aiTools));
        Assert.Equal(JsonValueKind.Array, aiTools.ValueKind);
        Assert.True(aiTools.GetArrayLength() >= 1);

        Assert.True(root.TryGetProperty("team_members", out var members));
        Assert.Equal(JsonValueKind.Array, members.ValueKind);
        Assert.Equal(3, members.GetArrayLength());

        foreach (var member in members.EnumerateArray())
        {
            Assert.False(string.IsNullOrWhiteSpace(GetRequiredString(member, "name")));
            _ = GetRequiredString(member, "student_id");
            Assert.False(string.IsNullOrWhiteSpace(GetRequiredString(member, "github_username")));
            Assert.False(string.IsNullOrWhiteSpace(GetRequiredString(member, "role")));
        }
    }

    [Fact]
    public void MandatoryDocs_ContainAllRequiredHeadingsMermaidDiagramsAndAdrs()
    {
        var repoRoot = FindRepositoryRoot();

        AssertContainsAllHeadings(
            Path.Combine(repoRoot, "docs", "01_PRD.md"),
            [
                "## Problem",
                "## Hedef Kitle",
                "## Kullanıcı Hikayeleri",
                "## MVP Kapsamı",
                "## Kapsam Dışı"
            ]);

        var architectureContent = AssertContainsAllHeadings(
            Path.Combine(repoRoot, "docs", "02_ARCHITECTURE.md"),
            [
                "## Sistem Mimarisi",
                "## Veritabanı Şeması (ERD)",
                "## API Özeti",
                "## Mimari Kararlar (ADR)"
            ]);
        Assert.Contains("```mermaid", architectureContent, StringComparison.Ordinal);
        Assert.Contains("erDiagram", architectureContent, StringComparison.Ordinal);
        Assert.Contains("### ADR-01", architectureContent, StringComparison.Ordinal);
        Assert.Contains("### ADR-02", architectureContent, StringComparison.Ordinal);

        AssertContainsAllHeadings(
            Path.Combine(repoRoot, "docs", "03_AI_WORKFLOW.md"),
            [
                "## Kullanılan YZ Araçları",
                "## Başarılı Prompt Örnekleri",
                "## YZ Hataları ve İnsan Müdahalesi"
            ]);

        AssertContainsAllHeadings(
            Path.Combine(repoRoot, "docs", "04_TEST_REPORT.md"),
            [
                "## Test Stratejisi",
                "## Çalıştırma Komutları",
                "## Test Sonuçları",
                "## Bilinen Kısıtlar"
            ]);
    }

    private static string FindRepositoryRoot()
    {
        var current = new DirectoryInfo(AppContext.BaseDirectory);
        while (current is not null)
        {
            if (File.Exists(Path.Combine(current.FullName, "SUBMISSION.json"))
                && Directory.Exists(Path.Combine(current.FullName, "src"))
                && Directory.Exists(Path.Combine(current.FullName, "docs")))
            {
                return current.FullName;
            }

            current = current.Parent;
        }

        throw new DirectoryNotFoundException("Repository root containing SUBMISSION.json could not be located.");
    }

    private static string GetRequiredString(JsonElement element, string propertyName)
    {
        Assert.True(element.TryGetProperty(propertyName, out var prop), $"Missing JSON key: {propertyName}");
        Assert.Equal(JsonValueKind.String, prop.ValueKind);
        return prop.GetString() ?? string.Empty;
    }

    private static void AssertNotLocalhost(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return;
        }

        Assert.DoesNotContain("localhost", url, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("127.0.0.1", url, StringComparison.OrdinalIgnoreCase);
    }

    private static string AssertContainsAllHeadings(string filePath, IReadOnlyList<string> expectedHeadings)
    {
        var content = File.ReadAllText(filePath);
        foreach (var heading in expectedHeadings)
        {
            Assert.Contains(heading, content, StringComparison.Ordinal);
        }

        return content;
    }
}
