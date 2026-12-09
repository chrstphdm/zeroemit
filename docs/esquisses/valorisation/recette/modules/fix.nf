process FIX {
    input:
    path reading
    path culture

    output:
    path "${reading.baseName}.fixed.json"

    script:
    """
    cat ${culture} > ${reading.baseName}.fixed.json
    """
}
