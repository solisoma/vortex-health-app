import sys
import os
import json
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from retrieval.retriever import DocumentRetriever


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/run_query.py \"<your question>\" <document_id>")
        print("Example: python scripts/run_query.py \"What was the patient's blood pressure?\" patient_record")
        sys.exit(1)

    user_query = sys.argv[1]

    # Get document_id from args or default
    document_id = sys.argv[2] if len(sys.argv) > 2 else "default_doc"
    tree_path = sys.argv[3] if len(sys.argv) > 3 else "output.json"

    retriever = DocumentRetriever(document_id=document_id, tree_path=tree_path)
    result = retriever.query(user_query)

    print("\n" + "=" * 50)
    print("RESPONSE")
    print("=" * 50)

    if result.narrative_summary:
        print(f"\nSummary:\n{result.narrative_summary}")

    # if result.data_table:
    #     print(f"\nData Table ({len(result.data_table)} rows):")
    #     for row in result.data_table:
    #         print(f"  Patient {row.patient_id}: {row.extracted_attributes}")

    # if result.chart:
    #     print(f"\nChart: [{result.chart.chart_type.upper()}] {result.chart.title}")
    #     for point in result.chart.data_points:
    #         print(f"  {point.label}: {point.value}")

    # if result.all_citations:
    #     print(f"\nCitations ({len(result.all_citations)}):")
    #     for c in result.all_citations:
    #         print(f"  [{c.document_id} | Page {c.page_number}] \"{c.exact_quote}\"")

    print("\n" + "=" * 50)

    # Also dump full result as JSON for downstream use
    with open("query_result.json", "w", encoding="utf-8") as f:
        json.dump(result.model_dump(), f, indent=2)
    print("Full result written to query_result.json")


if __name__ == "__main__":
    main()
