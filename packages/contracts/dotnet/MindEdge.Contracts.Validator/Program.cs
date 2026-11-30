using System.Text.Json;
using Json.Schema;

var contractRoot = FindContractRoot();
var schemaDocument = JsonDocument.Parse(File.ReadAllText(Path.Combine(contractRoot, "schema", "protocol.schema.json")));
var schema = JsonSchema.Build(schemaDocument.RootElement, new BuildOptions { Dialect = Dialect.Draft202012 });
var evaluationOptions = new EvaluationOptions
{
    OutputFormat = OutputFormat.List,
    RequireFormatValidation = true,
};

var failures = 0;
failures += ValidateFixtures("valid", expectedValidity: true);
failures += ValidateFixtures("invalid", expectedValidity: false);

if (failures > 0)
{
    Console.Error.WriteLine($"Contract compatibility failed with {failures} unexpected result(s).");
    return 1;
}

Console.WriteLine("C# contract compatibility passed: all shared fixtures produced the expected result.");
return 0;

int ValidateFixtures(string category, bool expectedValidity)
{
    var unexpectedResults = 0;
    foreach (var fixturePath in Directory.EnumerateFiles(Path.Combine(contractRoot, "fixtures", category), "*.json").Order())
    {
        using var fixtureDocument = JsonDocument.Parse(File.ReadAllText(fixturePath));
        var result = schema.Evaluate(fixtureDocument.RootElement, evaluationOptions);
        var passed = result.IsValid == expectedValidity;
        Console.WriteLine($"{(passed ? "PASS" : "FAIL")} {category}/{Path.GetFileName(fixturePath)} => valid={result.IsValid}");

        if (!passed)
        {
            unexpectedResults++;
            Console.Error.WriteLine(result);
        }
    }

    return unexpectedResults;
}

static string FindContractRoot()
{
    var current = new DirectoryInfo(AppContext.BaseDirectory);
    while (current is not null)
    {
        var candidate = Path.Combine(current.FullName, "packages", "contracts", "schema", "protocol.schema.json");
        if (File.Exists(candidate))
        {
            return Path.Combine(current.FullName, "packages", "contracts");
        }

        current = current.Parent;
    }

    throw new DirectoryNotFoundException("Could not locate packages/contracts from the validator output directory.");
}
